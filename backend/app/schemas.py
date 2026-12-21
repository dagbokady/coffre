from datetime import date
from datetime import date as Date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

PocketKind = Literal["cash", "mobile_money", "bank", "investment"]
TxType = Literal["income", "expense", "transfer"]
CategoryKind = Literal["expense", "income"]


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- Poches ----------
class PocketIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    kind: PocketKind = "cash"
    initial_balance: int = 0
    color: str = "#4f7cff"
    position: int = 0


class PocketPatch(BaseModel):
    name: str | None = None
    kind: PocketKind | None = None
    initial_balance: int | None = None
    color: str | None = None
    position: int | None = None
    archived: bool | None = None


class PocketOut(ORM):
    id: int
    name: str
    kind: str
    initial_balance: int
    color: str
    position: int
    archived: bool
    balance: int = 0
    allocated: int = 0
    free: int = 0


# ---------- Catégories ----------
class CategoryIn(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    kind: CategoryKind = "expense"
    icon: str = Field(default="other", max_length=24)
    color: str = "#8a8f98"


class CategoryPatch(BaseModel):
    name: str | None = None
    kind: CategoryKind | None = None
    icon: str | None = None
    color: str | None = None
    archived: bool | None = None


class CategoryOut(ORM):
    id: int
    name: str
    kind: str
    icon: str
    color: str
    archived: bool


# ---------- Transactions ----------
class TransactionIn(BaseModel):
    date: Date
    label: str = ""
    amount: int = Field(gt=0)
    type: TxType
    pocket_id: int
    to_pocket_id: int | None = None
    category_id: int | None = None


class TransactionOut(ORM):
    id: int
    date: Date
    label: str
    amount: int
    type: str
    pocket_id: int
    to_pocket_id: int | None
    category_id: int | None


class TransactionPage(BaseModel):
    items: list[TransactionOut]
    total: int


# ---------- Coffres ----------
class VaultIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    icon: str = Field(default="target", max_length=24)
    color: str = "#f5b041"
    target_amount: int = Field(gt=0)
    target_date: Date | None = None
    monthly_target: int = Field(ge=0, default=0)
    start_date: Date | None = None


class VaultPatch(BaseModel):
    name: str | None = None
    icon: str | None = None
    color: str | None = None
    target_amount: int | None = Field(default=None, gt=0)
    target_date: Date | None = None
    monthly_target: int | None = Field(default=None, ge=0)
    archived: bool | None = None


class VaultOut(ORM):
    id: int
    name: str
    icon: str
    color: str
    target_amount: int
    target_date: Date | None
    monthly_target: int
    start_date: Date
    archived: bool
    current: int = 0
    progress: float = 0
    expected_now: int = 0
    status: str = "sans_plan"
    pace: int = 0
    estimated_date: Date | None = None
    required_monthly: int | None = None
    by_pocket: dict[int, int] = {}


class AllocationIn(BaseModel):
    pocket_id: int
    amount: int = Field(description="Positif = flécher, négatif = défécher")
    date: Date | None = None
    note: str = ""


class AllocationOut(ORM):
    id: int
    vault_id: int
    pocket_id: int
    amount: int
    date: Date
    note: str


# ---------- Budget ----------
class EnvelopeIn(BaseModel):
    category_id: int
    amount: int = Field(ge=0)


class EnvelopeOut(BaseModel):
    category_id: int
    amount: int
    spent: int
    remaining: int
    ratio: float
    level: Literal["ok", "warning", "over"]


class BudgetOut(BaseModel):
    month: str
    envelopes: list[EnvelopeOut]
    total_allocated: int
    total_spent: int
    unbudgeted_spent: int


# ---------- Synthèses ----------
class MonthSummary(BaseModel):
    month: str
    income: int
    expense: int
    net: int
    savings_rate: float


class SnapshotOut(ORM):
    month: str
    income: int
    expense: int
    net: int
    net_worth: int
    score: int
    health: str
    details: dict
