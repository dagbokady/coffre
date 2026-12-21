import os
from datetime import date, timedelta

os.environ["DATABASE_URL"] = "sqlite:///./test_coffre.db"

import pytest
from fastapi.testclient import TestClient

from app.db import Base, engine
from app.logic import month_of, shift_month
from app.main import app


@pytest.fixture()
def client():
    Base.metadata.drop_all(engine)
    with TestClient(app) as c:
        yield c
    Base.metadata.drop_all(engine)


def _cat(client, name, kind="expense"):
    return next(c["id"] for c in client.get("/api/categories").json() if c["name"] == name and c["kind"] == kind)


def test_balances_transfers_and_allocations(client):
    om = client.post("/api/pockets", json={"name": "Orange Money", "kind": "mobile_money", "initial_balance": 200_000}).json()
    cash = client.post("/api/pockets", json={"name": "Cash", "kind": "cash"}).json()
    today = date.today().isoformat()

    client.post("/api/transactions", json={"date": today, "amount": 100_000, "type": "income", "pocket_id": om["id"], "category_id": _cat(client, "Clients", "income")})
    client.post("/api/transactions", json={"date": today, "amount": 15_000, "type": "expense", "pocket_id": om["id"], "category_id": _cat(client, "Transport")})
    r = client.post("/api/transactions", json={"date": today, "amount": 20_000, "type": "transfer", "pocket_id": om["id"], "to_pocket_id": cash["id"]})
    assert r.status_code == 201

    vault = client.post("/api/vaults", json={"name": "Voiture", "target_amount": 1_000_000, "monthly_target": 50_000}).json()
    assert client.post(f"/api/vaults/{vault['id']}/allocations", json={"pocket_id": om["id"], "amount": 50_000}).status_code == 201
    # On ne peut pas flécher plus que le libre de la poche
    assert client.post(f"/api/vaults/{vault['id']}/allocations", json={"pocket_id": cash["id"], "amount": 25_000}).status_code == 422

    pockets = {p["name"]: p for p in client.get("/api/pockets").json()}
    assert pockets["Orange Money"]["balance"] == 265_000
    assert pockets["Orange Money"]["allocated"] == 50_000
    assert pockets["Orange Money"]["free"] == 215_000
    assert pockets["Cash"]["balance"] == 20_000

    dash = client.get("/api/dashboard").json()
    assert dash["net_worth"] == 285_000
    assert dash["month"]["income"] == 100_000 and dash["month"]["expense"] == 15_000

    v = client.get(f"/api/vaults/{vault['id']}").json()
    assert v["current"] == 50_000 and v["progress"] == 0.05
    assert v["status"] == "en_avance"


def test_budget_projection_snapshot(client):
    om = client.post("/api/pockets", json={"name": "OM", "initial_balance": 0}).json()
    food = _cat(client, "Nourriture")
    month = month_of(date.today())
    client.put(f"/api/budgets/{month}", json=[{"category_id": food, "amount": 45_000}])
    client.post("/api/transactions", json={"date": date.today().isoformat(), "amount": 40_000, "type": "expense", "pocket_id": om["id"], "category_id": food})
    b = client.get(f"/api/budgets/{month}").json()
    assert b["envelopes"][0]["remaining"] == 5_000 and b["envelopes"][0]["level"] == "warning"

    # Deux mois passés : 300k de revenus, 200k de dépenses chacun
    for delta in (1, 2):
        d = date.fromisoformat(shift_month(month, -delta) + "-10")
        client.post("/api/transactions", json={"date": d.isoformat(), "amount": 300_000, "type": "income", "pocket_id": om["id"]})
        client.post("/api/transactions", json={"date": d.isoformat(), "amount": 200_000, "type": "expense", "pocket_id": om["id"], "category_id": food})

    p = client.get("/api/projections").json()
    assert p["averages"]["months"] == 2
    actuel, _, fort = p["scenarios"]
    assert actuel["monthly_saving"] == 100_000
    assert fort["monthly_saving"] == 140_000
    assert actuel["net_worth"]["3"] == p["net_worth"] + 300_000

    snaps = client.get("/api/snapshots").json()
    assert [s["month"] for s in snaps] == [shift_month(month, -1), shift_month(month, -2)]
    assert snaps[0]["health"] == "vert" and snaps[0]["net"] == 100_000


def test_transfer_validation(client):
    om = client.post("/api/pockets", json={"name": "OM"}).json()
    r = client.post("/api/transactions", json={"date": "2026-01-01", "amount": 1, "type": "transfer", "pocket_id": om["id"]})
    assert r.status_code == 422
    assert client.post("/api/transactions", json={"date": "2026-01-01", "amount": 1, "type": "expense", "pocket_id": om["id"], "category_id": _cat(client, "Clients", "income")}).status_code == 422


def test_legacy_emoji_icons_are_migrated(client):
    from app.db import SessionLocal
    from app.logic import migrate_icons
    from app.models import Category, Vault

    cats = {c["name"]: c for c in client.get("/api/categories").json()}
    assert cats["Nourriture"]["icon"] == "food"
    with SessionLocal() as db:
        db.get(Category, cats["Nourriture"]["id"]).icon = "🍽️"
        db.add(Vault(name="Maison", icon="🏠", target_amount=1000))
        db.commit()
        migrate_icons(db)
        assert db.get(Category, cats["Nourriture"]["id"]).icon == "food"
        assert db.query(Vault).one().icon == "home"
