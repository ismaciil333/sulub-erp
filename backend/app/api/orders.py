import uuid
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from pydantic import BaseModel

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.user import User
from app.models.order import Order, OrderItem, OrderStatus, PaymentMethod
from app.models.customer import Customer
from app.models.inventory import Part, StockLevel, StockMovement, Warehouse

router = APIRouter(prefix="/orders", tags=["orders"])


# ─── Schemas ─────────────────────────────────────────────────────────────────

class OrderItemIn(BaseModel):
    part_id: int
    quantity: float
    unit_price: float


class OrderCreate(BaseModel):
    customer_id: Optional[int] = None
    customer_name: Optional[str] = None
    items: List[OrderItemIn]
    payment_method: str = "cash"
    discount: float = 0.0
    tax: float = 0.0
    notes: Optional[str] = None
    warehouse_id: Optional[int] = None
    status: str = "pending"


class OrderStatusUpdate(BaseModel):
    status: str
    amount_paid: Optional[float] = None
    payment_method: Optional[str] = None


# ─── Helpers ─────────────────────────────────────────────────────────────────

def _generate_order_number(db: Session) -> str:
    count = db.query(Order).count()
    return f"ORD-{datetime.now().year}-{str(count + 1).zfill(5)}"


# ─── Routes ──────────────────────────────────────────────────────────────────

@router.get("")
def list_orders(
    status: Optional[str] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Order)
    if status:
        query = query.filter(Order.status == status)
    if search:
        query = query.filter(
            or_(Order.order_number.ilike(f"%{search}%"),
                Order.customer_name.ilike(f"%{search}%"))
        )
    total = query.count()
    items = query.order_by(Order.created_at.desc()).offset(skip).limit(limit).all()
    return {"total": total, "items": [o.to_dict() for o in items]}


@router.post("")
def create_order(
    data: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Resolve customer name
    customer_name = data.customer_name or "Walk-in Customer"
    if data.customer_id:
        customer = db.query(Customer).filter(Customer.id == data.customer_id).first()
        if customer:
            customer_name = customer.name

    # Get warehouse
    warehouse_id = data.warehouse_id
    if not warehouse_id:
        default_wh = db.query(Warehouse).filter(Warehouse.is_active == True).first()
        warehouse_id = default_wh.id if default_wh else None

    # Build order items and calculate totals
    order_items = []
    subtotal = 0.0

    for item_in in data.items:
        part = db.query(Part).filter(Part.id == item_in.part_id).first()
        if not part:
            raise HTTPException(status_code=404, detail=f"Part {item_in.part_id} not found")

        # Check stock if warehouse is set
        if warehouse_id:
            sl = db.query(StockLevel).filter(
                StockLevel.part_id == part.id,
                StockLevel.warehouse_id == warehouse_id
            ).first()
            if sl and sl.quantity < item_in.quantity and data.status != "draft":
                raise HTTPException(
                    status_code=400,
                    detail=f"Insufficient stock for '{part.name}'. Available: {sl.quantity}"
                )

        line_total = item_in.quantity * item_in.unit_price
        subtotal += line_total

        order_items.append(OrderItem(
            part_id=part.id,
            part_name=part.name,
            sku=part.sku,
            quantity=item_in.quantity,
            unit_price=item_in.unit_price,
            cost_price=part.cost_price,
            total_price=line_total,
        ))

    tax_amount = subtotal * (data.tax / 100)
    total = subtotal - data.discount + tax_amount

    order = Order(
        order_number=_generate_order_number(db),
        customer_id=data.customer_id,
        customer_name=customer_name,
        status=data.status,
        payment_method=data.payment_method,
        payment_status="unpaid",
        subtotal=subtotal,
        discount=data.discount,
        tax=tax_amount,
        total=total,
        amount_paid=0.0,
        notes=data.notes,
        created_by=current_user.id,
        warehouse_id=warehouse_id,
    )
    db.add(order)
    db.flush()

    for oi in order_items:
        oi.order_id = order.id
        db.add(oi)

    # Deduct stock for paid/delivered orders
    if data.status in ("paid", "delivered") and warehouse_id:
        for item_in in data.items:
            sl = db.query(StockLevel).filter(
                StockLevel.part_id == item_in.part_id,
                StockLevel.warehouse_id == warehouse_id
            ).first()
            if sl:
                sl.quantity -= item_in.quantity
                movement = StockMovement(
                    part_id=item_in.part_id,
                    warehouse_id=warehouse_id,
                    user_id=current_user.id,
                    type="out",
                    quantity=-item_in.quantity,
                    reference=order.order_number,
                )
                db.add(movement)

    # Update customer stats
    if data.customer_id:
        customer = db.query(Customer).filter(Customer.id == data.customer_id).first()
        if customer:
            customer.total_purchases += total

    db.commit()
    db.refresh(order)
    return order.to_dict()


@router.get("/{order_id}")
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order.to_dict()


@router.put("/{order_id}/status")
def update_order_status(
    order_id: int,
    data: OrderStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    old_status = order.status.value if order.status else "pending"
    new_status = data.status

    # Deduct stock when transitioning to paid/delivered for first time
    if new_status in ("paid", "delivered") and old_status not in ("paid", "delivered"):
        warehouse_id = order.warehouse_id
        if warehouse_id:
            for item in order.items:
                sl = db.query(StockLevel).filter(
                    StockLevel.part_id == item.part_id,
                    StockLevel.warehouse_id == warehouse_id
                ).first()
                if sl:
                    sl.quantity -= item.quantity
                    movement = StockMovement(
                        part_id=item.part_id,
                        warehouse_id=warehouse_id,
                        user_id=current_user.id,
                        type="out",
                        quantity=-item.quantity,
                        reference=order.order_number,
                    )
                    db.add(movement)

    order.status = new_status
    if data.amount_paid is not None:
        order.amount_paid = data.amount_paid
        if order.amount_paid >= order.total:
            order.payment_status = "paid"
        elif order.amount_paid > 0:
            order.payment_status = "partial"
        else:
            order.payment_status = "unpaid"

    if data.payment_method:
        order.payment_method = data.payment_method

    db.commit()
    db.refresh(order)
    return order.to_dict()


@router.delete("/{order_id}")
def cancel_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin", "manager"))
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    order.status = "cancelled"
    db.commit()
    return {"message": "Order cancelled"}
