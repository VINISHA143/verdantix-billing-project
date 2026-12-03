from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import Column, Numeric, UniqueConstraint
from sqlmodel import Field, SQLModel


class User(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    full_name: str = Field(max_length=120)
    username: str = Field(index=True, unique=True, max_length=40)
    email: str = Field(index=True, unique=True, max_length=254)
    password_hash: str
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class OwnedRecord(SQLModel):
    """Shared fields for rows scoped to one signed-in account."""

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    public_id: str = Field(max_length=80)


class Customer(OwnedRecord, table=True):
    __table_args__ = (UniqueConstraint("user_id", "public_id"),)
    name: str = Field(max_length=180)
    contact: str = Field(default="", max_length=120)
    email: str = Field(default="", max_length=254)
    phone: str = Field(default="", max_length=40)
    gstin: str = Field(default="", max_length=20)
    city: str = Field(default="", max_length=100)
    address: str = Field(default="", max_length=500)
    total_billed: Decimal = Field(default=Decimal("0"), sa_column=Column(Numeric(14, 2), nullable=False))
    outstanding: Decimal = Field(default=Decimal("0"), sa_column=Column(Numeric(14, 2), nullable=False))
    status: str = Field(default="Active", max_length=20)


class Product(OwnedRecord, table=True):
    __table_args__ = (
        UniqueConstraint("user_id", "public_id"),
        UniqueConstraint("user_id", "sku"),
    )
    name: str = Field(max_length=180)
    sku: str = Field(max_length=80)
    category: str = Field(default="General", max_length=100)
    type: str = Field(default="Product", max_length=20)
    price: Decimal = Field(sa_column=Column(Numeric(14, 2), nullable=False))
    tax_rate: Decimal = Field(default=Decimal("0"), sa_column=Column(Numeric(6, 2), nullable=False))
    stock: int | None = None
    status: str = Field(default="Active", max_length=20)
    description: str = Field(default="", max_length=1000)


class Supplier(OwnedRecord, table=True):
    __table_args__ = (UniqueConstraint("user_id", "public_id"),)
    name: str = Field(max_length=180)
    contact: str = Field(default="", max_length=120)
    email: str = Field(default="", max_length=254)
    phone: str = Field(default="", max_length=40)
    gstin: str = Field(default="", max_length=20)
    city: str = Field(default="", max_length=100)
    payment_terms: str = Field(default="30 days", max_length=80)
    total_purchased: Decimal = Field(default=Decimal("0"), sa_column=Column(Numeric(14, 2), nullable=False))
    outstanding: Decimal = Field(default=Decimal("0"), sa_column=Column(Numeric(14, 2), nullable=False))
    status: str = Field(default="Active", max_length=20)


class Invoice(OwnedRecord, table=True):
    __table_args__ = (UniqueConstraint("user_id", "public_id"),)
    customer: str = Field(max_length=180)
    email: str = Field(default="", max_length=254)
    issue_date: str = Field(max_length=10)
    due_date: str = Field(max_length=10)
    amount: Decimal = Field(sa_column=Column(Numeric(14, 2), nullable=False))
    amount_paid: Decimal = Field(default=Decimal("0"), sa_column=Column(Numeric(14, 2), nullable=False))
    balance_due: Decimal = Field(default=Decimal("0"), sa_column=Column(Numeric(14, 2), nullable=False))
    subtotal: Decimal = Field(default=Decimal("0"), sa_column=Column(Numeric(14, 2), nullable=False))
    discount: Decimal = Field(default=Decimal("0"), sa_column=Column(Numeric(14, 2), nullable=False))
    tax: Decimal = Field(default=Decimal("0"), sa_column=Column(Numeric(14, 2), nullable=False))
    status: str = Field(default="Pending", max_length=30)
    notes: str = Field(default="", max_length=2000)


class InvoiceItem(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    invoice_id: int = Field(foreign_key="invoice.id", index=True)
    product_public_id: str = Field(default="", max_length=80)
    name: str = Field(max_length=180)
    sku: str = Field(default="", max_length=80)
    type: str = Field(default="Product", max_length=20)
    price: Decimal = Field(sa_column=Column(Numeric(14, 2), nullable=False))
    tax_rate: Decimal = Field(default=Decimal("0"), sa_column=Column(Numeric(6, 2), nullable=False))
    quantity: int = Field(gt=0)


class Payment(OwnedRecord, table=True):
    __table_args__ = (UniqueConstraint("user_id", "public_id"),)
    invoice_id: str = Field(default="", max_length=80)
    customer: str = Field(max_length=180)
    date: str = Field(max_length=10)
    amount: Decimal = Field(sa_column=Column(Numeric(14, 2), nullable=False))
    method: str = Field(max_length=40)
    reference: str = Field(default="", max_length=120)


class Purchase(OwnedRecord, table=True):
    __table_args__ = (UniqueConstraint("user_id", "public_id"),)
    supplier_id: str = Field(max_length=80)
    supplier_name: str = Field(max_length=180)
    date: str = Field(max_length=10)
    reference: str = Field(default="", max_length=120)
    subtotal: Decimal = Field(default=Decimal("0"), sa_column=Column(Numeric(14, 2), nullable=False))
    tax: Decimal = Field(default=Decimal("0"), sa_column=Column(Numeric(14, 2), nullable=False))
    total: Decimal = Field(sa_column=Column(Numeric(14, 2), nullable=False))
    amount_paid: Decimal = Field(default=Decimal("0"), sa_column=Column(Numeric(14, 2), nullable=False))
    payable: Decimal = Field(default=Decimal("0"), sa_column=Column(Numeric(14, 2), nullable=False))
    payment_status: str = Field(default="Unpaid", max_length=30)
    status: str = Field(default="Received", max_length=30)


class PurchaseItem(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    purchase_id: int = Field(foreign_key="purchase.id", index=True)
    product_public_id: str = Field(default="", max_length=80)
    name: str = Field(max_length=180)
    sku: str = Field(default="", max_length=80)
    type: str = Field(default="Product", max_length=20)
    unit_cost: Decimal = Field(sa_column=Column(Numeric(14, 2), nullable=False))
    tax_rate: Decimal = Field(default=Decimal("0"), sa_column=Column(Numeric(6, 2), nullable=False))
    quantity: int = Field(gt=0)


class InventoryAdjustment(OwnedRecord, table=True):
    __table_args__ = (UniqueConstraint("user_id", "public_id"),)
    date: str = Field(max_length=10)
    product_id: str = Field(max_length=80)
    product_name: str = Field(max_length=180)
    direction: str = Field(max_length=8)
    quantity: int = Field(gt=0)
    reference: str = Field(default="", max_length=120)
    reason: str = Field(default="", max_length=500)
    stock_after: int
    stock_before: int


class BusinessSettings(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", unique=True, index=True)
    business_name: str = Field(default="Verdantix", max_length=180)
    legal_name: str = Field(default="", max_length=180)
    contact_name: str = Field(default="Administrator", max_length=120)
    email: str = Field(default="", max_length=254)
    phone: str = Field(default="", max_length=40)
    gstin: str = Field(default="", max_length=20)
    address: str = Field(default="", max_length=500)
    city: str = Field(default="", max_length=100)
    state: str = Field(default="", max_length=100)
    postal_code: str = Field(default="", max_length=20)
    country: str = Field(default="India", max_length=100)
    currency: str = Field(default="INR", max_length=3)
    invoice_prefix: str = Field(default="INV", max_length=10)
    payment_terms: int = 14
    default_tax_rate: Decimal = Field(default=Decimal("18"), sa_column=Column(Numeric(6, 2), nullable=False))
