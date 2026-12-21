"""Entités de Coffre. Tous les montants sont des entiers en FCFA."""

from datetime import date, datetime

from sqlalchemy import JSON, BigInteger, Boolean, Date, DateTime, ForeignKey, Integer, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base

POCKET_KINDS = ("cash", "mobile_money", "bank", "investment")
TX_TYPES = ("income", "expense", "transfer")
CATEGORY_KINDS = ("expense", "income")


class Pocket(Base):
    """Un endroit où l'argent existe réellement (cash, Orange Money, banque…)."""

    __tablename__ = "pockets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(80))
    kind: Mapped[str] = mapped_column(String(20), default="cash")
    initial_balance: Mapped[int] = mapped_column(BigInteger, default=0)
    color: Mapped[str] = mapped_column(String(9), default="#4f7cff")
    position: Mapped[int] = mapped_column(Integer, default=0)
    archived: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())


class Category(Base):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(60))
    kind: Mapped[str] = mapped_column(String(10), default="expense")
    icon: Mapped[str] = mapped_column(String(24), default="other")
    color: Mapped[str] = mapped_column(String(9), default="#8a8f98")
    archived: Mapped[bool] = mapped_column(Boolean, default=False)


class Transaction(Base):
    """Mouvement d'argent. `amount` est toujours positif ; `type` donne le sens.

    Un transfert sort de `pocket_id` et entre dans `to_pocket_id` (ex. retrait
    Orange Money → cash) : il ne compte ni en revenu ni en dépense.
    """

    __tablename__ = "transactions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    date: Mapped[date] = mapped_column(Date, index=True)
    label: Mapped[str] = mapped_column(String(140), default="")
    amount: Mapped[int] = mapped_column(BigInteger)
    type: Mapped[str] = mapped_column(String(10), index=True)
    pocket_id: Mapped[int] = mapped_column(ForeignKey("pockets.id"), index=True)
    to_pocket_id: Mapped[int | None] = mapped_column(ForeignKey("pockets.id"), nullable=True)
    category_id: Mapped[int | None] = mapped_column(ForeignKey("categories.id"), nullable=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    category: Mapped[Category | None] = relationship(lazy="joined")


class Vault(Base):
    """Coffre-objectif : marquage virtuel d'une partie de l'épargne réelle."""

    __tablename__ = "vaults"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(80))
    icon: Mapped[str] = mapped_column(String(24), default="target")
    color: Mapped[str] = mapped_column(String(9), default="#f5b041")
    target_amount: Mapped[int] = mapped_column(BigInteger)
    target_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    monthly_target: Mapped[int] = mapped_column(BigInteger, default=0)
    start_date: Mapped[date] = mapped_column(Date, default=date.today)
    archived: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())


class Allocation(Base):
    """Fléchage d'argent d'une poche vers un coffre. Négatif = défléchage."""

    __tablename__ = "allocations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    vault_id: Mapped[int] = mapped_column(ForeignKey("vaults.id", ondelete="CASCADE"), index=True)
    pocket_id: Mapped[int] = mapped_column(ForeignKey("pockets.id"), index=True)
    amount: Mapped[int] = mapped_column(BigInteger)
    date: Mapped[date] = mapped_column(Date, default=date.today)
    note: Mapped[str] = mapped_column(String(140), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())


class Budget(Base):
    """Enveloppe : montant alloué à une catégorie pour un mois (YYYY-MM)."""

    __tablename__ = "budgets"
    __table_args__ = (UniqueConstraint("month", "category_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    month: Mapped[str] = mapped_column(String(7), index=True)
    category_id: Mapped[int] = mapped_column(ForeignKey("categories.id"))
    amount: Mapped[int] = mapped_column(BigInteger)


class MonthlySnapshot(Base):
    """Récap calculé d'un mois terminé."""

    __tablename__ = "monthly_snapshots"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    month: Mapped[str] = mapped_column(String(7), unique=True)
    income: Mapped[int] = mapped_column(BigInteger)
    expense: Mapped[int] = mapped_column(BigInteger)
    net: Mapped[int] = mapped_column(BigInteger)
    net_worth: Mapped[int] = mapped_column(BigInteger)
    score: Mapped[int] = mapped_column(Integer)
    health: Mapped[str] = mapped_column(String(10))
    details: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
