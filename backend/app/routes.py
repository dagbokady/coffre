import csv
import io
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from . import logic
from .db import get_db
from .models import Allocation, Budget, Category, MonthlySnapshot, Pocket, Transaction, Vault
from .schemas import (
    AllocationIn,
    AllocationOut,
    BudgetOut,
    CategoryIn,
    CategoryOut,
    CategoryPatch,
    EnvelopeIn,
    PocketIn,
    PocketOut,
    PocketPatch,
    SnapshotOut,
    TransactionIn,
    TransactionOut,
    TransactionPage,
    VaultIn,
    VaultOut,
    VaultPatch,
)

router = APIRouter(prefix="/api")
MONTH = Query(pattern=r"^\d{4}-\d{2}$")


def _get(db: Session, model, obj_id: int):
    obj = db.get(model, obj_id)
    if obj is None:
        raise HTTPException(404, f"{model.__name__} {obj_id} introuvable")
    return obj


def _month_path(month: str) -> str:
    try:
        logic.month_bounds(month)
    except ValueError:
        raise HTTPException(422, "Mois attendu au format AAAA-MM")
    return month


# ======================================================== poches
def _pocket_out(p: Pocket, figs: dict) -> PocketOut:
    f = figs.get(p.id, {"balance": p.initial_balance, "allocated": 0, "free": p.initial_balance})
    return PocketOut.model_validate(p).model_copy(update=f)


@router.get("/pockets", response_model=list[PocketOut])
def list_pockets(include_archived: bool = False, db: Session = Depends(get_db)):
    q = select(Pocket).order_by(Pocket.position, Pocket.id)
    if not include_archived:
        q = q.where(Pocket.archived.is_(False))
    figs = logic.pocket_figures(db)
    return [_pocket_out(p, figs) for p in db.scalars(q)]


@router.post("/pockets", response_model=PocketOut, status_code=201)
def create_pocket(body: PocketIn, db: Session = Depends(get_db)):
    p = Pocket(**body.model_dump())
    db.add(p)
    db.commit()
    return _pocket_out(p, logic.pocket_figures(db))


@router.patch("/pockets/{pocket_id}", response_model=PocketOut)
def update_pocket(pocket_id: int, body: PocketPatch, db: Session = Depends(get_db)):
    p = _get(db, Pocket, pocket_id)
    for k, v in body.model_dump(exclude_unset=True).items():
        setattr(p, k, v)
    db.commit()
    return _pocket_out(p, logic.pocket_figures(db))


@router.post("/pockets/{pocket_id}/adjust", response_model=TransactionOut, status_code=201)
def adjust_pocket(pocket_id: int, actual_balance: int, db: Session = Depends(get_db)):
    """Recale le solde sur la réalité en créant une transaction d'ajustement."""
    _get(db, Pocket, pocket_id)
    current = logic.pocket_figures(db)[pocket_id]["balance"]
    diff = actual_balance - current
    if diff == 0:
        raise HTTPException(400, "Le solde est déjà juste")
    tx = Transaction(
        date=date.today(),
        label="Ajustement de solde",
        amount=abs(diff),
        type="income" if diff > 0 else "expense",
        pocket_id=pocket_id,
    )
    db.add(tx)
    db.commit()
    return tx


@router.delete("/pockets/{pocket_id}", status_code=204)
def delete_pocket(pocket_id: int, db: Session = Depends(get_db)):
    p = _get(db, Pocket, pocket_id)
    used = db.scalar(
        select(func.count(Transaction.id)).where(
            or_(Transaction.pocket_id == pocket_id, Transaction.to_pocket_id == pocket_id)
        )
    ) or db.scalar(select(func.count(Allocation.id)).where(Allocation.pocket_id == pocket_id))
    if used:
        p.archived = True  # on garde l'historique
    else:
        db.delete(p)
    db.commit()


# ======================================================== catégories
@router.get("/categories", response_model=list[CategoryOut])
def list_categories(include_archived: bool = False, db: Session = Depends(get_db)):
    q = select(Category).order_by(Category.kind.desc(), Category.id)
    if not include_archived:
        q = q.where(Category.archived.is_(False))
    return db.scalars(q).all()


@router.post("/categories", response_model=CategoryOut, status_code=201)
def create_category(body: CategoryIn, db: Session = Depends(get_db)):
    c = Category(**body.model_dump())
    db.add(c)
    db.commit()
    return c


@router.patch("/categories/{category_id}", response_model=CategoryOut)
def update_category(category_id: int, body: CategoryPatch, db: Session = Depends(get_db)):
    c = _get(db, Category, category_id)
    for k, v in body.model_dump(exclude_unset=True).items():
        setattr(c, k, v)
    db.commit()
    return c


@router.delete("/categories/{category_id}", status_code=204)
def delete_category(category_id: int, db: Session = Depends(get_db)):
    c = _get(db, Category, category_id)
    used = db.scalar(select(func.count(Transaction.id)).where(Transaction.category_id == category_id))
    if used:
        c.archived = True
    else:
        db.query(Budget).filter(Budget.category_id == category_id).delete()
        db.delete(c)
    db.commit()


# ======================================================== transactions
def _validate_tx(db: Session, body: TransactionIn) -> None:
    _get(db, Pocket, body.pocket_id)
    if body.type == "transfer":
        if body.to_pocket_id is None or body.to_pocket_id == body.pocket_id:
            raise HTTPException(422, "Un transfert demande une poche de destination différente")
        _get(db, Pocket, body.to_pocket_id)
        body.category_id = None
    else:
        body.to_pocket_id = None
        if body.category_id is not None:
            cat = _get(db, Category, body.category_id)
            if cat.kind != body.type:
                raise HTTPException(422, "Catégorie incompatible avec le type de transaction")


@router.get("/transactions", response_model=TransactionPage)
def list_transactions(
    pocket_id: int | None = None,
    category_id: int | None = None,
    type: str | None = None,
    start: date | None = None,
    end: date | None = None,
    q: str | None = None,
    limit: int = Query(50, le=500),
    offset: int = 0,
    db: Session = Depends(get_db),
):
    stmt = select(Transaction)
    if pocket_id:
        stmt = stmt.where(or_(Transaction.pocket_id == pocket_id, Transaction.to_pocket_id == pocket_id))
    if category_id:
        stmt = stmt.where(Transaction.category_id == category_id)
    if type:
        stmt = stmt.where(Transaction.type == type)
    if start:
        stmt = stmt.where(Transaction.date >= start)
    if end:
        stmt = stmt.where(Transaction.date <= end)
    if q:
        stmt = stmt.where(Transaction.label.ilike(f"%{q}%"))
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    items = db.scalars(
        stmt.order_by(Transaction.date.desc(), Transaction.id.desc()).limit(limit).offset(offset)
    ).all()
    return {"items": items, "total": total}


@router.post("/transactions", response_model=TransactionOut, status_code=201)
def create_transaction(body: TransactionIn, db: Session = Depends(get_db)):
    _validate_tx(db, body)
    tx = Transaction(**body.model_dump())
    db.add(tx)
    db.commit()
    return tx


@router.put("/transactions/{tx_id}", response_model=TransactionOut)
def update_transaction(tx_id: int, body: TransactionIn, db: Session = Depends(get_db)):
    tx = _get(db, Transaction, tx_id)
    _validate_tx(db, body)
    for k, v in body.model_dump().items():
        setattr(tx, k, v)
    db.commit()
    return tx


@router.delete("/transactions/{tx_id}", status_code=204)
def delete_transaction(tx_id: int, db: Session = Depends(get_db)):
    db.delete(_get(db, Transaction, tx_id))
    db.commit()


@router.get("/stats/spending")
def stats_spending(start: date, end: date, db: Session = Depends(get_db)):
    """Dépenses par catégorie entre start et end (inclus)."""
    from datetime import timedelta

    rows = logic.spending_by_category(db, start, end + timedelta(days=1))
    return {"start": start, "end": end, "total": sum(r["amount"] for r in rows), "by_category": rows}


# ======================================================== coffres
def _vault_out(db: Session, v: Vault) -> VaultOut:
    return VaultOut.model_validate(v).model_copy(update=logic.vault_stats(db, v))


@router.get("/vaults", response_model=list[VaultOut])
def list_vaults(include_archived: bool = False, db: Session = Depends(get_db)):
    q = select(Vault).order_by(Vault.id)
    if not include_archived:
        q = q.where(Vault.archived.is_(False))
    return [_vault_out(db, v) for v in db.scalars(q)]


@router.get("/vaults/{vault_id}", response_model=VaultOut)
def get_vault(vault_id: int, db: Session = Depends(get_db)):
    return _vault_out(db, _get(db, Vault, vault_id))


@router.post("/vaults", response_model=VaultOut, status_code=201)
def create_vault(body: VaultIn, db: Session = Depends(get_db)):
    data = body.model_dump()
    data["start_date"] = data["start_date"] or date.today()
    v = Vault(**data)
    db.add(v)
    db.commit()
    return _vault_out(db, v)


@router.patch("/vaults/{vault_id}", response_model=VaultOut)
def update_vault(vault_id: int, body: VaultPatch, db: Session = Depends(get_db)):
    v = _get(db, Vault, vault_id)
    for k, val in body.model_dump(exclude_unset=True).items():
        setattr(v, k, val)
    db.commit()
    return _vault_out(db, v)


@router.delete("/vaults/{vault_id}", status_code=204)
def delete_vault(vault_id: int, db: Session = Depends(get_db)):
    """Supprimer un coffre libère tout l'argent qui y était fléché."""
    v = _get(db, Vault, vault_id)
    db.query(Allocation).filter(Allocation.vault_id == vault_id).delete()
    db.delete(v)
    db.commit()


@router.get("/vaults/{vault_id}/allocations", response_model=list[AllocationOut])
def list_allocations(vault_id: int, db: Session = Depends(get_db)):
    _get(db, Vault, vault_id)
    return db.scalars(
        select(Allocation).where(Allocation.vault_id == vault_id).order_by(Allocation.date.desc(), Allocation.id.desc())
    ).all()


@router.post("/vaults/{vault_id}/allocations", response_model=AllocationOut, status_code=201)
def create_allocation(vault_id: int, body: AllocationIn, db: Session = Depends(get_db)):
    v = _get(db, Vault, vault_id)
    _get(db, Pocket, body.pocket_id)
    if body.amount == 0:
        raise HTTPException(422, "Montant nul")
    if body.amount > 0:
        free = logic.pocket_figures(db)[body.pocket_id]["free"]
        if body.amount > free:
            raise HTTPException(422, f"Cette poche n'a que {free} FCFA de libre")
    else:
        in_pocket = logic.vault_stats(db, v)["by_pocket"].get(body.pocket_id, 0)
        if -body.amount > in_pocket:
            raise HTTPException(422, f"Ce coffre n'a que {in_pocket} FCFA fléchés sur cette poche")
    a = Allocation(
        vault_id=vault_id, pocket_id=body.pocket_id, amount=body.amount, date=body.date or date.today(), note=body.note
    )
    db.add(a)
    db.commit()
    return a


@router.delete("/allocations/{allocation_id}", status_code=204)
def delete_allocation(allocation_id: int, db: Session = Depends(get_db)):
    db.delete(_get(db, Allocation, allocation_id))
    db.commit()


# ======================================================== budget
@router.get("/budgets/{month}", response_model=BudgetOut)
def get_budget(month: str, db: Session = Depends(get_db)):
    return logic.budget_for_month(db, _month_path(month))


@router.put("/budgets/{month}", response_model=BudgetOut)
def set_budget(month: str, envelopes: list[EnvelopeIn], db: Session = Depends(get_db)):
    """Remplace toutes les enveloppes du mois (montant 0 = enveloppe retirée)."""
    _month_path(month)
    db.query(Budget).filter(Budget.month == month).delete()
    seen = set()
    for e in envelopes:
        if e.amount > 0 and e.category_id not in seen:
            _get(db, Category, e.category_id)
            db.add(Budget(month=month, category_id=e.category_id, amount=e.amount))
            seen.add(e.category_id)
    db.commit()
    return logic.budget_for_month(db, month)


@router.post("/budgets/{month}/copy-previous", response_model=BudgetOut)
def copy_previous_budget(month: str, db: Session = Depends(get_db)):
    _month_path(month)
    prev = logic.shift_month(month, -1)
    previous = db.scalars(select(Budget).where(Budget.month == prev)).all()
    if not previous:
        raise HTTPException(404, "Aucun budget le mois précédent")
    db.query(Budget).filter(Budget.month == month).delete()
    for b in previous:
        db.add(Budget(month=month, category_id=b.category_id, amount=b.amount))
    db.commit()
    return logic.budget_for_month(db, month)


# ======================================================== synthèses
@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db)):
    today = date.today()
    month = logic.month_of(today)
    figs = logic.pocket_figures(db)
    pockets = db.scalars(select(Pocket).where(Pocket.archived.is_(False)).order_by(Pocket.position, Pocket.id)).all()
    by_kind: dict[str, int] = {}
    for p in pockets:
        by_kind[p.kind] = by_kind.get(p.kind, 0) + figs[p.id]["balance"]
    budget = logic.budget_for_month(db, month)
    return {
        "today": today,
        "net_worth": sum(figs[p.id]["balance"] for p in pockets),
        "allocated": sum(figs[p.id]["allocated"] for p in pockets),
        "by_kind": by_kind,
        "pockets": [_pocket_out(p, figs) for p in pockets],
        "month": logic.month_summary(db, month),
        "previous_month": logic.month_summary(db, logic.shift_month(month, -1)),
        "budget_alerts": [e for e in budget["envelopes"] if e["level"] != "ok"],
        "health": logic.health_score(db, month, today),
    }


@router.get("/projections")
def projections(db: Session = Depends(get_db)):
    return logic.projections(db)


@router.get("/summary/{month}")
def month_health(month: str, db: Session = Depends(get_db)):
    return logic.health_score(db, _month_path(month))


@router.get("/snapshots", response_model=list[SnapshotOut])
def list_snapshots(db: Session = Depends(get_db)):
    logic.ensure_snapshots(db)
    return db.scalars(select(MonthlySnapshot).order_by(MonthlySnapshot.month.desc())).all()


@router.post("/snapshots/{month}", response_model=SnapshotOut)
def rebuild_snapshot(month: str, db: Session = Depends(get_db)):
    snap = logic.build_snapshot(db, _month_path(month))
    db.commit()
    return snap


# ======================================================== export
@router.get("/export.json")
def export_json(db: Session = Depends(get_db)):
    def rows(model):
        return [{c.name: getattr(o, c.name) for c in model.__table__.columns} for o in db.scalars(select(model))]

    payload = {
        "exported_at": date.today(),
        "pockets": rows(Pocket),
        "categories": rows(Category),
        "transactions": rows(Transaction),
        "vaults": rows(Vault),
        "allocations": rows(Allocation),
        "budgets": rows(Budget),
        "snapshots": rows(MonthlySnapshot),
    }
    from fastapi.encoders import jsonable_encoder
    import json

    return Response(
        json.dumps(jsonable_encoder(payload), ensure_ascii=False, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="coffre-{date.today()}.json"'},
    )


@router.get("/export/transactions.csv")
def export_csv(db: Session = Depends(get_db)):
    pockets = {p.id: p.name for p in db.scalars(select(Pocket))}
    cats = {c.id: c.name for c in db.scalars(select(Category))}
    buf = io.StringIO()
    w = csv.writer(buf, delimiter=";")
    w.writerow(["date", "type", "montant", "libelle", "categorie", "poche", "poche_destination"])
    for t in db.scalars(select(Transaction).order_by(Transaction.date, Transaction.id)):
        w.writerow(
            [
                t.date.isoformat(),
                t.type,
                t.amount,
                t.label,
                cats.get(t.category_id, ""),
                pockets.get(t.pocket_id, ""),
                pockets.get(t.to_pocket_id, ""),
            ]
        )
    return Response(
        "\ufeff" + buf.getvalue(),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="coffre-transactions-{date.today()}.csv"'},
    )
