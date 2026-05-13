from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from datetime import datetime, timezone, timedelta

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.inventory import Part, StockLevel, StockMovement, Category
from app.models.order import Order, OrderItem, OrderStatus
from app.models.customer import Customer
from app.models.supplier import Supplier

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    last_month_start = (month_start - timedelta(days=1)).replace(day=1)

    # ── Inventory ─────────────────────────────────────────────────────────────
    total_parts = db.query(Part).filter(Part.is_active == True).count()

    # Inventory value = sum(stock * cost_price per part per warehouse)
    stock_value_result = db.query(
        func.sum(StockLevel.quantity * Part.cost_price)
    ).join(Part, StockLevel.part_id == Part.id).scalar() or 0.0

    # Low stock = parts where total stock <= reorder level
    all_parts = db.query(Part).filter(Part.is_active == True).all()
    low_stock_count = sum(
        1 for p in all_parts
        if sum(sl.quantity for sl in p.stock_levels) <= p.reorder_level
    )

    # ── Orders ────────────────────────────────────────────────────────────────
    total_orders = db.query(Order).count()
    pending_orders = db.query(Order).filter(Order.status == OrderStatus.pending).count()

    # Revenue this month (paid/delivered orders)
    revenue_this_month = db.query(func.sum(Order.total)).filter(
        Order.status.in_(["paid", "delivered"]),
        Order.created_at >= month_start
    ).scalar() or 0.0

    revenue_last_month = db.query(func.sum(Order.total)).filter(
        Order.status.in_(["paid", "delivered"]),
        Order.created_at >= last_month_start,
        Order.created_at < month_start
    ).scalar() or 0.0

    # Profit this month
    profit_this_month = 0.0
    this_month_orders = db.query(Order).filter(
        Order.status.in_(["paid", "delivered"]),
        Order.created_at >= month_start
    ).all()
    for order in this_month_orders:
        for item in order.items:
            profit_this_month += (item.unit_price - item.cost_price) * item.quantity

    # ── Customers & Suppliers ────────────────────────────────────────────────
    total_customers = db.query(Customer).filter(Customer.is_active == True).count()
    total_suppliers = db.query(Supplier).filter(Supplier.is_active == True).count()

    # ── Top Selling Parts (this month) ────────────────────────────────────────
    top_parts_raw = db.query(
        OrderItem.part_name,
        OrderItem.sku,
        func.sum(OrderItem.quantity).label("qty_sold"),
        func.sum(OrderItem.total_price).label("revenue"),
    ).join(Order, OrderItem.order_id == Order.id).filter(
        Order.status.in_(["paid", "delivered"]),
        Order.created_at >= month_start
    ).group_by(OrderItem.part_id, OrderItem.part_name, OrderItem.sku).order_by(
        func.sum(OrderItem.quantity).desc()
    ).limit(5).all()

    top_parts = [
        {"name": r.part_name, "sku": r.sku, "qty_sold": float(r.qty_sold), "revenue": float(r.revenue)}
        for r in top_parts_raw
    ]

    # ── Recent Orders ────────────────────────────────────────────────────────
    recent_orders = db.query(Order).order_by(Order.created_at.desc()).limit(8).all()

    # ── Monthly Revenue Trend (last 6 months) ────────────────────────────────
    monthly_trend = []
    for i in range(5, -1, -1):
        period_start = (now - timedelta(days=30 * i)).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        period_end = (period_start + timedelta(days=32)).replace(day=1)
        rev = db.query(func.sum(Order.total)).filter(
            Order.status.in_(["paid", "delivered"]),
            Order.created_at >= period_start,
            Order.created_at < period_end
        ).scalar() or 0.0
        monthly_trend.append({
            "month": period_start.strftime("%b %Y"),
            "revenue": round(float(rev), 2)
        })

    # ── Revenue growth % ─────────────────────────────────────────────────────
    if revenue_last_month > 0:
        growth = ((revenue_this_month - revenue_last_month) / revenue_last_month) * 100
    else:
        growth = 100.0 if revenue_this_month > 0 else 0.0

    return {
        "inventory": {
            "total_parts": total_parts,
            "stock_value": round(stock_value_result, 2),
            "low_stock_count": low_stock_count,
        },
        "orders": {
            "total": total_orders,
            "pending": pending_orders,
            "revenue_this_month": round(revenue_this_month, 2),
            "revenue_last_month": round(revenue_last_month, 2),
            "revenue_growth_pct": round(growth, 1),
            "profit_this_month": round(profit_this_month, 2),
        },
        "crm": {
            "total_customers": total_customers,
            "total_suppliers": total_suppliers,
        },
        "top_parts": top_parts,
        "recent_orders": [o.to_dict() for o in recent_orders],
        "monthly_trend": monthly_trend,
    }
