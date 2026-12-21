"""Remplit Coffre avec ~3 mois d'utilisation fictive, via l'API.

    uv run python scripts/demo_seed.py            # API sur http://127.0.0.1:8000
    uv run python scripts/demo_seed.py --url URL --token CODE

Refuse de tourner si des poches existent déjà : il ne mélange jamais la démo
avec de vraies données. Pour repartir de zéro : arrête l'API, supprime
backend/coffre.db, relance l'API.
"""

import argparse
import json
import random
import sys
import urllib.error
import urllib.request
from datetime import date, timedelta

parser = argparse.ArgumentParser()
parser.add_argument("--url", default="http://127.0.0.1:8000")
parser.add_argument("--token", default="")
args = parser.parse_args()
BASE = args.url.rstrip("/") + "/api"


def call(method, path, body=None):
    headers = {"Content-Type": "application/json"}
    if args.token:
        headers["Authorization"] = f"Bearer {args.token}"
    req = urllib.request.Request(
        BASE + path, method=method, headers=headers, data=json.dumps(body).encode() if body is not None else None
    )
    try:
        with urllib.request.urlopen(req) as r:
            raw = r.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        sys.exit(f"{method} {path} → {e.code} {e.read().decode()}")
    except urllib.error.URLError:
        sys.exit(f"API injoignable sur {BASE}. Lance d'abord : uv run uvicorn app.main:app --port 8000")


if call("GET", "/pockets?include_archived=true"):
    sys.exit("La base contient déjà des poches : démo annulée pour ne rien mélanger.")

rng = random.Random(2026)
today = date.today()


def month_start(d: date, back: int) -> date:
    idx = d.year * 12 + d.month - 1 - back
    return date(idx // 12, idx % 12 + 1, 1)


start = month_start(today, 3)
cat = {(c["name"], c["kind"]): c["id"] for c in call("GET", "/categories")}
E = lambda name: cat[(name, "expense")]  # noqa: E731
I = lambda name: cat[(name, "income")]  # noqa: E731

# ------------------------------------------------------------------ poches
pockets = {}
for name, kind, bal, color in [
    ("Orange Money", "mobile_money", 145_000, "#ff7a00"),
    ("Wave", "mobile_money", 40_000, "#5bc8ef"),
    ("Cash", "cash", 25_000, "#3ecf8e"),
    ("Compte SGCI", "bank", 1_500_000, "#4f7cff"),
    ("BRVM", "investment", 350_000, "#9b7bef"),
]:
    pockets[name] = call("POST", "/pockets", {"name": name, "kind": kind, "initial_balance": bal, "color": color})["id"]
OM, WAVE, CASH, BANK, BRVM = (pockets[n] for n in ("Orange Money", "Wave", "Cash", "Compte SGCI", "BRVM"))

n_tx = 0


def tx(d, amount, type_, pocket, category=None, label="", to=None):
    global n_tx
    if d > today:
        return
    body = {"date": d.isoformat(), "amount": int(amount), "type": type_, "pocket_id": pocket, "label": label}
    if type_ == "transfer":
        body["to_pocket_id"] = to
    else:
        body["category_id"] = category
    call("POST", "/transactions", body)
    n_tx += 1


def r500(lo, hi):
    return rng.randrange(lo, hi + 1, 500)


# ------------------------------------------------------------------ 3 mois + mois en cours
# Le 2e mois est volontairement plus dépensier (fêtes, réparation) : on voit
# ainsi un mois orange/rouge au milieu de mois verts.
for back in (3, 2, 1, 0):
    m0 = month_start(today, back)
    nxt = month_start(today, back - 1) if back else date(9999, 1, 1)
    days = [m0 + timedelta(days=i) for i in range(31) if m0 + timedelta(days=i) < nxt]
    rough = back == 2

    # Revenus
    tx(m0 + timedelta(days=4), rng.choice([480_000, 520_000, 550_000]), "income", BANK, I("Clients"), "Paiement client GL Prime")
    tx(m0 + timedelta(days=17), rng.choice([150_000, 180_000, 220_000]), "income", OM, I("Clients"), "Mission freelance")
    if back in (3, 1):
        tx(m0 + timedelta(days=11), 50_000, "income", WAVE, I("Famille"), "Soutien famille")
    if back == 2:
        tx(m0 + timedelta(days=25), 18_000, "income", BRVM, I("Autres revenus"), "Dividendes Sonatel")

    # Charges fixes
    tx(m0, 150_000, "expense", BANK, E("Logement"), "Loyer")
    tx(m0 + timedelta(days=6), r500(14_000, 21_000), "expense", OM, E("Logement"), "Facture CIE")
    tx(m0 + timedelta(days=8), r500(5_000, 8_000), "expense", OM, E("Logement"), "Facture SODECI")
    tx(m0 + timedelta(days=2), 15_000, "expense", OM, E("Abonnements"), "Box internet")
    tx(m0 + timedelta(days=3), 10_000, "expense", OM, E("Abonnements"), "Canal+")
    tx(m0 + timedelta(days=9), 5_000, "expense", OM, E("Abonnements"), "Forfait mobile")
    tx(m0 + timedelta(days=12), 7_000, "expense", BANK, E("Abonnements"), "Abonnement logiciel")
    tx(m0 + timedelta(days=14), 30_000, "expense", WAVE, E("Famille"), "Envoi aux parents")

    # Retraits pour avoir du cash chaque semaine
    for d in days:
        if d.weekday() == 0:
            tx(d, 40_000 if not rough else 50_000, "transfer", OM, label="Retrait", to=CASH)
    tx(m0 + timedelta(days=5), 80_000, "transfer", BANK, label="Recharge Wave", to=WAVE)
    tx(m0 + timedelta(days=5), 200_000, "transfer", BANK, label="Virement vers Orange Money", to=OM)

    # Quotidien
    for d in days:
        if rng.random() < 0.75:
            tx(d, r500(1_000, 3_500), "expense", CASH, E("Transport"), rng.choice(["Taxi", "Gbaka", "Woro-woro", "Yango"]))
        if rng.random() < 0.55:
            tx(d, r500(1_500, 4_500), "expense", CASH, E("Nourriture"), rng.choice(["Maquis midi", "Garba", "Allocodrome"]))
        if d.weekday() == 5:
            tx(d, r500(18_000, 32_000), "expense", WAVE if rng.random() < 0.5 else CASH, E("Nourriture"), "Marché de Cocody")
            if rng.random() < (0.9 if rough else 0.55):
                tx(d, r500(8_000, 25_000 if not rough else 45_000), "expense", OM, E("Loisirs"), rng.choice(["Sortie Zone 4", "Cinéma", "Anniversaire", "Plage Assinie"]))
        if d.weekday() == 3 and rng.random() < 0.6:
            tx(d, r500(10_000, 15_000), "expense", OM, E("Transport"), "Carburant")
    if back == 1:
        tx(m0 + timedelta(days=20), 12_500, "expense", OM, E("Santé"), "Pharmacie")
    if rough:
        tx(m0 + timedelta(days=19), 85_000, "expense", BANK, E("Projets"), "Réparation ordinateur")
        tx(m0 + timedelta(days=23), 35_000, "expense", OM, E("Famille"), "Cérémonie familiale")
        tx(m0 + timedelta(days=26), 18_000, "expense", CASH, E("Santé"), "Consultation clinique")
    if back == 3:
        tx(m0 + timedelta(days=15), 60_000, "expense", BANK, E("Projets"), "Nom de domaine + hébergement")

    # Budget du mois
    month = m0.strftime("%Y-%m")
    call(
        "PUT",
        f"/budgets/{month}",
        [
            {"category_id": E(n), "amount": a}
            for n, a in [
                ("Logement", 180_000),
                ("Nourriture", 140_000),
                ("Transport", 75_000),
                ("Abonnements", 40_000),
                ("Loisirs", 50_000),
                ("Famille", 40_000),
                ("Santé", 15_000),
            ]
        ],
    )

# ------------------------------------------------------------------ coffres
vaults = {}
for name, icon, color, target, monthly, target_date in [
    ("Maison", "home", "#f5b041", 15_000_000, 150_000, None),
    ("Voiture", "car", "#5b9def", 4_000_000, 100_000, "2029-06-30"),
    ("Fonds d'urgence", "shield", "#4fc3a1", 900_000, 75_000, None),
]:
    vaults[name] = call(
        "POST",
        "/vaults",
        {
            "name": name,
            "icon": icon,
            "color": color,
            "target_amount": target,
            "monthly_target": monthly,
            "target_date": target_date,
            "start_date": start.isoformat(),
        },
    )["id"]


def flech(vault, pocket, amount, d, note=""):
    if d <= today:
        call("POST", f"/vaults/{vaults[vault]}/allocations", {"pocket_id": pocket, "amount": amount, "date": d.isoformat(), "note": note})


# Épargne déjà existante au démarrage
flech("Maison", BANK, 300_000, start, "Épargne existante")
flech("Fonds d'urgence", BRVM, 200_000, start, "Portefeuille BRVM")
# Fléchages mensuels après les paiements clients (le mois difficile, on saute la voiture)
for back in (3, 2, 1, 0):
    d = month_start(today, back) + timedelta(days=5)
    flech("Maison", BANK, 150_000, d)
    if back != 2:
        flech("Voiture", OM if back else BANK, 100_000, d + timedelta(days=13))
    flech("Fonds d'urgence", WAVE if back >= 2 else BANK, 50_000, d + timedelta(days=1))

dash = call("GET", "/dashboard")
snaps = call("GET", "/snapshots")
print(f"✓ {len(pockets)} poches, {n_tx} transactions, {len(vaults)} coffres, budgets sur 4 mois")
print(f"  Patrimoine : {dash['net_worth']:,} FCFA (dont {dash['allocated']:,} fléchés)".replace(",", " "))
for p in dash["pockets"]:
    print(f"  · {p['name']:<14} {p['balance']:>12,} FCFA   libre {p['free']:>12,}".replace(",", " "))
print("  Récaps :", ", ".join(f"{s['month']} {s['score']}/100 {s['health']}" for s in snaps))
