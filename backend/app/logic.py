"""Calculs métier : soldes, coffres, budget, projections, snapshots.

Rien n'est stocké en double : les soldes des poches et la valeur des coffres se
recalculent toujours à partir des transactions et des affectations.
"""

from __future__ import annotations

import math
from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .models import Allocation, Budget, Category, MonthlySnapshot, Pocket, Transaction, Vault

DAYS_PER_MONTH = 30.44


# ---------------------------------------------------------------- mois
def month_of(d: date) -> str:
    return f"{d.year:04d}-{d.month:02d}"


def month_bounds(month: str) -> tuple[date, date]:
    """Premier jour du mois et premier jour du mois suivant (exclu)."""
    y, m = (int(x) for x in month.split("-"))
    start = date(y, m, 1)
    end = date(y + (m == 12), 1 if m == 12 else m + 1, 1)
    return start, end


def shift_month(month: str, delta: int) -> str:
    y, m = (int(x) for x in month.split("-"))
    idx = y * 12 + (m - 1) + delta
    return f"{idx // 12:04d}-{idx % 12 + 1:02d}"


def add_months(d: date, months: float) -> date:
    return d + timedelta(days=round(months * DAYS_PER_MONTH))


# ---------------------------------------------------------------- poches
def pocket_figures(db: Session) -> dict[int, dict[str, int]]:
    """Solde, montant fléché et montant libre de chaque poche."""
    pockets = db.scalars(select(Pocket)).all()
    out = {p.id: {"balance": p.initial_balance, "allocated": 0} for p in pockets}

    rows = db.execute(
        select(Transaction.pocket_id, Transaction.type, func.coalesce(func.sum(Transaction.amount), 0)).group_by(
            Transaction.pocket_id, Transaction.type
        )
    ).all()
    for pocket_id, tx_type, total in rows:
        if pocket_id not in out:
            continue
        out[pocket_id]["balance"] += int(total) if tx_type == "income" else -int(total)

    rows = db.execute(
        select(Transaction.to_pocket_id, func.coalesce(func.sum(Transaction.amount), 0))
        .where(Transaction.type == "transfer", Transaction.to_pocket_id.is_not(None))
        .group_by(Transaction.to_pocket_id)
    ).all()
    for pocket_id, total in rows:
        if pocket_id in out:
            out[pocket_id]["balance"] += int(total)

    rows = db.execute(
        select(Allocation.pocket_id, func.coalesce(func.sum(Allocation.amount), 0))
        .join(Vault, Vault.id == Allocation.vault_id)
        .where(Vault.archived.is_(False))
        .group_by(Allocation.pocket_id)
    ).all()
    for pocket_id, total in rows:
        if pocket_id in out:
            out[pocket_id]["allocated"] += int(total)

    for fig in out.values():
        fig["free"] = fig["balance"] - fig["allocated"]
    return out


def net_worth(db: Session) -> int:
    figs = pocket_figures(db)
    active = {p.id for p in db.scalars(select(Pocket).where(Pocket.archived.is_(False)))}
    return sum(f["balance"] for pid, f in figs.items() if pid in active)


# ---------------------------------------------------------------- flux
def flows(db: Session, start: date, end: date) -> tuple[int, int]:
    """(revenus, dépenses) entre start inclus et end exclu. Les transferts sont ignorés."""
    rows = db.execute(
        select(Transaction.type, func.coalesce(func.sum(Transaction.amount), 0))
        .where(Transaction.date >= start, Transaction.date < end, Transaction.type != "transfer")
        .group_by(Transaction.type)
    ).all()
    d = {t: int(v) for t, v in rows}
    return d.get("income", 0), d.get("expense", 0)


def month_summary(db: Session, month: str) -> dict:
    income, expense = flows(db, *month_bounds(month))
    net = income - expense
    return {
        "month": month,
        "income": income,
        "expense": expense,
        "net": net,
        "savings_rate": round(net / income, 4) if income else 0.0,
    }


def spending_by_category(db: Session, start: date, end: date) -> list[dict]:
    rows = db.execute(
        select(Transaction.category_id, func.sum(Transaction.amount))
        .where(Transaction.type == "expense", Transaction.date >= start, Transaction.date < end)
        .group_by(Transaction.category_id)
        .order_by(func.sum(Transaction.amount).desc())
    ).all()
    return [{"category_id": cid, "amount": int(total)} for cid, total in rows]


def first_activity(db: Session) -> date | None:
    return db.scalar(select(func.min(Transaction.date)))


# ---------------------------------------------------------------- coffres
def vault_stats(db: Session, vault: Vault, today: date | None = None) -> dict:
    today = today or date.today()
    allocs = db.execute(
        select(Allocation.pocket_id, Allocation.amount, Allocation.date).where(Allocation.vault_id == vault.id)
    ).all()
    current = sum(int(a.amount) for a in allocs)
    by_pocket: dict[int, int] = {}
    for a in allocs:
        by_pocket[a.pocket_id] = by_pocket.get(a.pocket_id, 0) + int(a.amount)
    by_pocket = {k: v for k, v in by_pocket.items() if v}

    remaining = max(vault.target_amount - current, 0)

    # Rythme réel : ce qui a été fléché sur les 3 derniers mois (hors fléchage initial
    # du jour de démarrage, qui reflète une épargne déjà existante).
    since = add_months(today, -3)
    window_start = max(since, vault.start_date + timedelta(days=1))
    recent = sum(int(a.amount) for a in allocs if a.date >= window_start)
    window_months = max((today - window_start).days / DAYS_PER_MONTH, 1.0)
    real_pace = max(round(recent / window_months), 0)
    pace = real_pace or vault.monthly_target

    # Ce qu'il "devrait" y avoir aujourd'hui selon le plan mensuel.
    elapsed = max((today - vault.start_date).days / DAYS_PER_MONTH, 0)
    expected = min(vault.target_amount, round(vault.monthly_target * elapsed))

    if current >= vault.target_amount:
        status = "atteint"
    elif vault.monthly_target <= 0:
        status = "sans_plan"
    else:
        tolerance = vault.monthly_target * 0.25
        if current >= expected + tolerance:
            status = "en_avance"
        elif current < expected - tolerance:
            status = "en_retard"
        else:
            status = "dans_les_temps"

    estimated = None
    if remaining == 0:
        estimated = today
    elif pace > 0:
        estimated = add_months(today, remaining / pace)

    required = None
    if vault.target_date and remaining > 0:
        months_left = (vault.target_date - today).days / DAYS_PER_MONTH
        required = math.ceil(remaining / months_left) if months_left > 0 else remaining

    return {
        "current": current,
        "progress": round(current / vault.target_amount, 4) if vault.target_amount else 0,
        "expected_now": expected,
        "status": status,
        "pace": pace,
        "estimated_date": estimated,
        "required_monthly": required,
        "by_pocket": by_pocket,
    }


# ---------------------------------------------------------------- budget
def budget_for_month(db: Session, month: str) -> dict:
    start, end = month_bounds(month)
    spent_by_cat = {r["category_id"]: r["amount"] for r in spending_by_category(db, start, end)}
    budgets = db.scalars(select(Budget).where(Budget.month == month)).all()

    envelopes = []
    for b in budgets:
        spent = spent_by_cat.get(b.category_id, 0)
        ratio = spent / b.amount if b.amount else (1.0 if spent else 0.0)
        level = "over" if spent > b.amount else "warning" if ratio >= 0.8 else "ok"
        envelopes.append(
            {
                "category_id": b.category_id,
                "amount": b.amount,
                "spent": spent,
                "remaining": b.amount - spent,
                "ratio": round(ratio, 4),
                "level": level,
            }
        )
    envelopes.sort(key=lambda e: -e["ratio"])
    budgeted = {b.category_id for b in budgets}
    return {
        "month": month,
        "envelopes": envelopes,
        "total_allocated": sum(b.amount for b in budgets),
        "total_spent": sum(e["spent"] for e in envelopes),
        "unbudgeted_spent": sum(v for k, v in spent_by_cat.items() if k not in budgeted),
    }


# ---------------------------------------------------------------- projections
SCENARIOS = (
    ("actuel", "Comme maintenant", 1.0),
    ("modere", "Effort modéré (−10 %)", 0.9),
    ("fort", "Effort fort (−20 %)", 0.8),
)


def averages(db: Session, today: date | None = None) -> dict:
    """Revenus et dépenses mensuels moyens sur les 3 derniers mois complets.

    Si l'historique est trop court (aucun mois complet), on extrapole le mois en
    cours au prorata des jours écoulés.
    """
    today = today or date.today()
    first = first_activity(db)
    current = month_of(today)
    if first is None:
        return {"income": 0, "expense": 0, "months": 0, "basis": "aucune donnée"}

    months = [shift_month(current, -i) for i in (3, 2, 1)]
    months = [m for m in months if m >= month_of(first)]
    if months:
        inc = exp = 0
        for m in months:
            i, e = flows(db, *month_bounds(m))
            inc, exp = inc + i, exp + e
        n = len(months)
        return {
            "income": round(inc / n),
            "expense": round(exp / n),
            "months": n,
            "basis": f"moyenne des {n} dernier{'s' if n > 1 else ''} mois complet{'s' if n > 1 else ''}",
        }

    start, end = month_bounds(current)
    inc, exp = flows(db, start, end)
    days_elapsed = max((today - max(start, first)).days + 1, 1)
    factor = DAYS_PER_MONTH / days_elapsed
    return {
        "income": round(inc * factor),
        "expense": round(exp * factor),
        "months": 0,
        "basis": f"mois en cours extrapolé ({days_elapsed} jour{'s' if days_elapsed > 1 else ''} de données)",
    }


def projections(db: Session, today: date | None = None) -> dict:
    today = today or date.today()
    avg = averages(db, today)
    worth = net_worth(db)
    vaults = db.scalars(select(Vault).where(Vault.archived.is_(False))).all()
    stats = {v.id: vault_stats(db, v, today) for v in vaults}
    total_plan = sum(v.monthly_target for v in vaults if stats[v.id]["status"] != "atteint")

    scenarios = []
    for key, label, factor in SCENARIOS:
        expense = round(avg["expense"] * factor)
        monthly_saving = avg["income"] - expense
        horizons = {str(n): worth + monthly_saving * n for n in (1, 3, 6, 12)}

        vault_dates = []
        open_vaults = [v for v in vaults if stats[v.id]["status"] != "atteint"]
        for v in vaults:
            st = stats[v.id]
            remaining = max(v.target_amount - st["current"], 0)
            if remaining == 0:
                vault_dates.append({"vault_id": v.id, "monthly": 0, "date": today, "months": 0})
                continue
            # L'épargne du scénario est répartie entre les coffres au prorata de
            # leur plan mensuel (ou à parts égales s'il n'y a aucun plan).
            if monthly_saving <= 0:
                share = 0
            elif total_plan > 0:
                share = monthly_saving * v.monthly_target / total_plan
            else:
                share = monthly_saving / len(open_vaults)
            if share > 0:
                months = remaining / share
                vault_dates.append(
                    {
                        "vault_id": v.id,
                        "monthly": round(share),
                        "date": add_months(today, months),
                        "months": round(months, 1),
                    }
                )
            else:
                vault_dates.append({"vault_id": v.id, "monthly": 0, "date": None, "months": None})

        scenarios.append(
            {
                "key": key,
                "label": label,
                "expense_factor": factor,
                "monthly_income": avg["income"],
                "monthly_expense": expense,
                "monthly_saving": monthly_saving,
                "net_worth": horizons,
                "vaults": vault_dates,
            }
        )

    return {"today": today, "net_worth": worth, "averages": avg, "scenarios": scenarios}


# ---------------------------------------------------------------- santé & snapshots
def health_score(db: Session, month: str, today: date | None = None) -> dict:
    """Score sur 100 :
    - 60 pts : taux d'épargne (30 % ou plus = plein score, négatif = 0)
    - 20 pts : part des enveloppes budgétaires respectées
    - 20 pts : part des coffres dans les temps ou en avance
    Couleur : vert si on épargne (net > 0), rouge si on dépense plus qu'on ne gagne.
    """
    summary = month_summary(db, month)
    rate = summary["savings_rate"]
    savings_pts = 60 * min(max(rate, 0) / 0.30, 1)

    budget = budget_for_month(db, month)
    envs = budget["envelopes"]
    budget_pts = 20 * (sum(1 for e in envs if e["level"] != "over") / len(envs)) if envs else 10

    _, end = month_bounds(month)
    ref = min(today or date.today(), end - timedelta(days=1))
    vaults = db.scalars(select(Vault).where(Vault.archived.is_(False), Vault.start_date <= ref)).all()
    vstats = [(v, vault_stats(db, v, ref)) for v in vaults]
    planned = [s for _, s in vstats if s["status"] != "sans_plan"]
    good = sum(1 for s in planned if s["status"] in ("en_avance", "dans_les_temps", "atteint"))
    vault_pts = 20 * good / len(planned) if planned else 10

    score = round(savings_pts + budget_pts + vault_pts)
    if summary["net"] < 0:
        health = "rouge"
    elif rate >= 0.10:
        health = "vert"
    else:
        health = "orange"

    return {
        **summary,
        "score": score,
        "health": health,
        "breakdown": {
            "epargne": round(savings_pts),
            "budget": round(budget_pts),
            "coffres": round(vault_pts),
        },
        "envelopes_over": sum(1 for e in envs if e["level"] == "over"),
        "vaults": [
            {"vault_id": v.id, "name": v.name, "current": s["current"], "progress": s["progress"], "status": s["status"]}
            for v, s in vstats
        ],
    }


def build_snapshot(db: Session, month: str) -> MonthlySnapshot:
    h = health_score(db, month)
    _, end = month_bounds(month)
    # Patrimoine à la fin du mois : patrimoine actuel moins les flux postérieurs.
    later_in, later_out = flows(db, end, date(9999, 1, 1))
    worth_end = net_worth(db) - later_in + later_out
    details = {
        "savings_rate": h["savings_rate"],
        "breakdown": h["breakdown"],
        "envelopes_over": h["envelopes_over"],
        "vaults": h["vaults"],
        "top_categories": spending_by_category(db, *month_bounds(month))[:5],
    }
    snap = db.scalar(select(MonthlySnapshot).where(MonthlySnapshot.month == month))
    if snap is None:
        snap = MonthlySnapshot(month=month)
        db.add(snap)
    snap.income, snap.expense, snap.net = h["income"], h["expense"], h["net"]
    snap.net_worth, snap.score, snap.health, snap.details = worth_end, h["score"], h["health"], details
    return snap


def ensure_snapshots(db: Session, today: date | None = None) -> None:
    """Calcule les récaps manquants pour chaque mois terminé depuis la première transaction."""
    today = today or date.today()
    first = first_activity(db)
    if first is None:
        return
    existing = set(db.scalars(select(MonthlySnapshot.month)))
    m, current = month_of(first), month_of(today)
    changed = False
    while m < current:
        if m not in existing:
            build_snapshot(db, m)
            changed = True
        m = shift_month(m, 1)
    if changed:
        db.commit()


# ---------------------------------------------------------------- données initiales
DEFAULT_CATEGORIES = [
    ("Nourriture", "expense", "food", "#ef8a5b"),
    ("Transport", "expense", "taxi", "#5b9def"),
    ("Abonnements", "expense", "subscriptions", "#9b7bef"),
    ("Loisirs", "expense", "leisure", "#ef5bb0"),
    ("Santé", "expense", "health", "#4fc3a1"),
    ("Logement", "expense", "home", "#c9a26b"),
    ("Famille", "expense", "family", "#f2c14e"),
    ("Projets", "expense", "projects", "#6bc96b"),
    ("Autres dépenses", "expense", "other", "#8a8f98"),
    ("Clients", "income", "briefcase", "#3ecf8e"),
    ("Salaire", "income", "salary", "#2fb67c"),
    ("Famille", "income", "gift", "#7fd1ae"),
    ("Autres revenus", "income", "coins", "#9ad9bd"),
]

# Anciennes versions : icônes stockées en emoji → clés du jeu d'icônes SVG.
LEGACY_ICONS = {
    "🍽️": "food", "🍽": "food", "🚕": "taxi", "🚗": "car", "📱": "subscriptions", "🎉": "leisure",
    "💊": "health", "🏠": "home", "👪": "family", "🛠️": "projects", "🛠": "projects", "•": "other",
    "💼": "briefcase", "💰": "salary", "🤝": "gift", "➕": "coins", "🎓": "education", "✈️": "plane",
    "✈": "plane", "💍": "diamond", "🛡️": "shield", "🛡": "shield", "💻": "laptop", "🎯": "target",
}


def migrate_icons(db: Session) -> None:
    changed = False
    for model in (Category, Vault):
        for obj in db.scalars(select(model).where(model.icon.in_(list(LEGACY_ICONS)))):
            obj.icon = LEGACY_ICONS[obj.icon]
            changed = True
    if changed:
        db.commit()


def seed(db: Session) -> None:
    migrate_icons(db)
    if db.scalar(select(func.count(Category.id))):
        return
    for name, kind, icon, color in DEFAULT_CATEGORIES:
        db.add(Category(name=name, kind=kind, icon=icon, color=color))
    db.commit()
