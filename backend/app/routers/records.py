from decimal import Decimal
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, delete, select

from app.database import get_session
from app.models import (
    BusinessSettings,
    Customer,
    InventoryAdjustment,
    Invoice,
    InvoiceItem,
    Payment,
    Product,
    Purchase,
    PurchaseItem,
    Supplier,
    User,
)
from app.security import get_current_user

router = APIRouter(prefix="/records", tags=["billing records"])

MODELS = {
    "customers": Customer,
    "products": Product,
    "suppliers": Supplier,
    "purchases": Purchase,
    "invoices": Invoice,
    "payments": Payment,
    "inventory-adjustments": InventoryAdjustment,
    "business-settings": BusinessSettings,
}
PREFIXES = {
    "customers": "CUS",
    "products": "PRD",
    "suppliers": "SUP",
    "purchases": "PUR",
    "invoices": "INV",
    "payments": "PAY",
    "inventory-adjustments": "ADJ",
}

# Database columns map to the existing camelCase billingStore payloads.
FIELD_MAPS: dict[str, dict[str, str]] = {
    "customers": {
        "name": "name", "contact": "contact", "email": "email", "phone": "phone",
        "gstin": "gstin", "city": "city", "address": "address",
        "total_billed": "totalBilled", "outstanding": "outstanding", "status": "status",
    },
    "products": {
        "name": "name", "sku": "sku", "category": "category", "type": "type",
        "price": "price", "tax_rate": "taxRate", "stock": "stock",
        "status": "status", "description": "description",
    },
    "suppliers": {
        "name": "name", "contact": "contact", "email": "email", "phone": "phone",
        "gstin": "gstin", "city": "city", "payment_terms": "paymentTerms",
        "total_purchased": "totalPurchased", "outstanding": "outstanding", "status": "status",
    },
    "invoices": {
        "customer": "customer", "email": "email", "issue_date": "issueDate", "due_date": "dueDate",
        "amount": "amount", "amount_paid": "amountPaid", "balance_due": "balanceDue",
        "subtotal": "subtotal", "discount": "discount", "tax": "tax", "status": "status", "notes": "notes",
    },
    "payments": {
        "invoice_id": "invoiceId", "customer": "customer", "date": "date",
        "amount": "amount", "method": "method", "reference": "reference",
    },
    "purchases": {
        "supplier_id": "supplierId", "supplier_name": "supplierName", "date": "date",
        "reference": "reference", "subtotal": "subtotal", "tax": "tax", "total": "total",
        "amount_paid": "amountPaid", "payable": "payable", "payment_status": "paymentStatus", "status": "status",
    },
    "inventory-adjustments": {
        "date": "date", "product_id": "productId", "product_name": "productName",
        "direction": "direction", "quantity": "quantity", "reference": "reference",
        "reason": "reason", "stock_after": "stockAfter", "stock_before": "stockBefore",
    },
    "business-settings": {
        "business_name": "businessName", "legal_name": "legalName", "contact_name": "contactName",
        "email": "email", "phone": "phone", "gstin": "gstin", "address": "address", "city": "city",
        "state": "state", "postal_code": "postalCode", "country": "country", "currency": "currency",
        "invoice_prefix": "invoicePrefix", "payment_terms": "paymentTerms", "default_tax_rate": "defaultTaxRate",
    },
}
DECIMAL_FIELDS = {
    "total_billed", "outstanding", "price", "tax_rate", "total_purchased", "amount", "amount_paid",
    "balance_due", "subtotal", "discount", "tax", "total", "payable", "default_tax_rate",
}


def fail_unknown(resource: str) -> None:
    if resource not in MODELS:
        raise HTTPException(status_code=404, detail="Unknown billing resource.")


def next_public_id(session: Session, user_id: int, resource: str) -> str:
    prefix = PREFIXES[resource]
    model = MODELS[resource]
    rows = session.exec(select(model.public_id).where(model.user_id == user_id)).all()
    numbers = []
    for value in rows:
        try:
            numbers.append(int(value.removeprefix(f"{prefix}-")))
        except ValueError:
            continue
    return f"{prefix}-{max(numbers, default=1000) + 1}"


def owned_record(session: Session, user_id: int, resource: str, public_id: str):
    model = MODELS[resource]
    return session.exec(
        select(model).where(model.user_id == user_id, model.public_id == public_id)
    ).first()


def parse_fields(resource: str, payload: dict[str, Any]) -> dict[str, Any]:
    values = {}
    for column, key in FIELD_MAPS[resource].items():
        if key not in payload:
            continue
        value = payload[key]
        if column in DECIMAL_FIELDS and value is not None:
            try:
                value = Decimal(str(value))
            except (ValueError, ArithmeticError):
                raise HTTPException(status_code=422, detail=f"{key} must be a valid number.") from None
        values[column] = value
    return values


def serialize_item(item: InvoiceItem | PurchaseItem, purchase: bool = False) -> dict[str, Any]:
    data = {
        "id": item.product_public_id,
        "name": item.name,
        "sku": item.sku,
        "type": item.type,
        "quantity": item.quantity,
        "taxRate": float(item.tax_rate),
    }
    if purchase:
        data["unitCost"] = float(item.unit_cost)
    else:
        data["price"] = float(item.price)
    return data


def serialize(session: Session, resource: str, record: Any) -> dict[str, Any]:
    data: dict[str, Any] = {"id": record.public_id}
    for column, key in FIELD_MAPS[resource].items():
        value = getattr(record, column)
        if isinstance(value, Decimal):
            value = float(value)
        data[key] = value
    if resource == "invoices":
        items = session.exec(select(InvoiceItem).where(InvoiceItem.invoice_id == record.id)).all()
        data["items"] = [serialize_item(item) for item in items]
    elif resource == "purchases":
        items = session.exec(select(PurchaseItem).where(PurchaseItem.purchase_id == record.id)).all()
        data["items"] = [serialize_item(item, purchase=True) for item in items]
    return data


def set_items(session: Session, resource: str, record: Any, payload: dict[str, Any]) -> None:
    raw_items = payload.get("items", [])
    if not isinstance(raw_items, list):
        raise HTTPException(status_code=422, detail="items must be a list.")
    if resource == "invoices":
        session.exec(delete(InvoiceItem).where(InvoiceItem.invoice_id == record.id))
        for item in raw_items:
            if not isinstance(item, dict):
                raise HTTPException(status_code=422, detail="Each invoice item must be an object.")
            session.add(InvoiceItem(
                invoice_id=record.id,
                product_public_id=str(item.get("id", "")),
                name=str(item.get("name", "Item")),
                sku=str(item.get("sku", "")),
                type=str(item.get("type", "Product")),
                price=Decimal(str(item.get("price", 0))),
                tax_rate=Decimal(str(item.get("taxRate", 0))),
                quantity=int(item.get("quantity", 1)),
            ))
    elif resource == "purchases":
        session.exec(delete(PurchaseItem).where(PurchaseItem.purchase_id == record.id))
        for item in raw_items:
            if not isinstance(item, dict):
                raise HTTPException(status_code=422, detail="Each purchase item must be an object.")
            session.add(PurchaseItem(
                purchase_id=record.id,
                product_public_id=str(item.get("id", "")),
                name=str(item.get("name", "Item")),
                sku=str(item.get("sku", "")),
                type=str(item.get("type", "Product")),
                unit_cost=Decimal(str(item.get("unitCost", item.get("price", 0)))),
                tax_rate=Decimal(str(item.get("taxRate", 0))),
                quantity=int(item.get("quantity", 1)),
            ))


def create_row(session: Session, user_id: int, resource: str, payload: dict[str, Any]):
    if resource == "business-settings":
        record = session.exec(select(BusinessSettings).where(BusinessSettings.user_id == user_id)).first()
        if record is None:
            record = BusinessSettings(user_id=user_id)
        for key, value in parse_fields(resource, payload).items():
            setattr(record, key, value)
        session.add(record)
        return record

    public_id = str(payload.get("id") or next_public_id(session, user_id, resource))
    if owned_record(session, user_id, resource, public_id):
        raise HTTPException(status_code=409, detail="That record ID already exists.")
    model = MODELS[resource]
    try:
        record = model(user_id=user_id, public_id=public_id, **parse_fields(resource, payload))
    except ValidationError as error:
        raise HTTPException(status_code=422, detail=error.errors(include_url=False)) from None
    session.add(record)
    session.flush()
    set_items(session, resource, record, payload)
    return record


def delete_collection(session: Session, user_id: int, resource: str) -> None:
    model = MODELS[resource]
    if resource == "invoices":
        ids = select(Invoice.id).where(Invoice.user_id == user_id)
        session.exec(delete(InvoiceItem).where(InvoiceItem.invoice_id.in_(ids)))
    elif resource == "purchases":
        ids = select(Purchase.id).where(Purchase.user_id == user_id)
        session.exec(delete(PurchaseItem).where(PurchaseItem.purchase_id.in_(ids)))
    session.exec(delete(model).where(model.user_id == user_id))


@router.get("/{resource}")
def list_records(
    resource: str,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    fail_unknown(resource)
    if resource == "business-settings":
        record = session.exec(select(BusinessSettings).where(BusinessSettings.user_id == user.id)).first()
        return serialize(session, resource, record) if record else {}
    model = MODELS[resource]
    rows = session.exec(
        select(model).where(model.user_id == user.id).order_by(model.id.desc())
    ).all()
    return [serialize(session, resource, row) for row in rows]


@router.post("/{resource}", status_code=status.HTTP_201_CREATED)
def create_record(
    resource: str,
    payload: dict[str, Any],
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    fail_unknown(resource)
    try:
        record = create_row(session, user.id, resource, payload)
        session.commit()
        session.refresh(record)
        return serialize(session, resource, record)
    except IntegrityError:
        session.rollback()
        raise HTTPException(status_code=409, detail="A record with that ID or SKU already exists.") from None


@router.put("/{resource}")
def replace_collection(
    resource: str,
    payload: list[dict[str, Any]] | dict[str, Any],
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    """Replace a user's typed SQL rows to match the frontend store's save API."""
    fail_unknown(resource)
    if resource == "business-settings":
        if not isinstance(payload, dict):
            raise HTTPException(status_code=422, detail="Business settings must be a JSON object.")
        items = [payload]
    else:
        if not isinstance(payload, list) or any(not isinstance(item, dict) for item in payload):
            raise HTTPException(status_code=422, detail="A list of JSON objects is required.")
        items = payload
    if len(items) > 10000:
        raise HTTPException(status_code=413, detail="The collection is too large to replace at once.")

    try:
        if resource == "business-settings":
            result = create_row(session, user.id, resource, items[0] if items else {})
            session.commit()
            session.refresh(result)
            return serialize(session, resource, result)

        ids = [str(item.get("id", "")) for item in items if item.get("id")]
        if len(ids) != len(set(ids)):
            raise HTTPException(status_code=409, detail="The collection contains duplicate record IDs.")
        delete_collection(session, user.id, resource)
        session.flush()
        records = [create_row(session, user.id, resource, item) for item in items]
        session.commit()
        return [serialize(session, resource, row) for row in records]
    except HTTPException:
        session.rollback()
        raise
    except IntegrityError:
        session.rollback()
        raise HTTPException(status_code=409, detail="A record with that ID or SKU already exists.") from None


@router.put("/{resource}/{public_id}")
def update_record(
    resource: str,
    public_id: str,
    payload: dict[str, Any],
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    fail_unknown(resource)
    if resource == "business-settings":
        return replace_collection(resource, payload, user, session)
    record = owned_record(session, user.id, resource, public_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Record not found.")
    for key, value in parse_fields(resource, payload).items():
        setattr(record, key, value)
    if "items" in payload:
        set_items(session, resource, record, payload)
    try:
        session.add(record)
        session.commit()
        session.refresh(record)
    except IntegrityError:
        session.rollback()
        raise HTTPException(status_code=409, detail="A record with that SKU already exists.") from None
    return serialize(session, resource, record)


@router.delete("/{resource}/{public_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_record(
    resource: str,
    public_id: str,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    fail_unknown(resource)
    if resource == "business-settings":
        raise HTTPException(status_code=405, detail="Business settings cannot be deleted.")
    record = owned_record(session, user.id, resource, public_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Record not found.")
    if resource == "invoices":
        session.exec(delete(InvoiceItem).where(InvoiceItem.invoice_id == record.id))
    elif resource == "purchases":
        session.exec(delete(PurchaseItem).where(PurchaseItem.purchase_id == record.id))
    session.delete(record)
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
