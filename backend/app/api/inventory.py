from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from pydantic import BaseModel

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.user import User
from app.models.inventory import Category, Warehouse, Part, StockLevel, StockMovement

router = APIRouter(prefix="/inventory", tags=["inventory"])

# ─── Schemas ──────────────────────────────────────────────────────────────────

class PartCreate(BaseModel):
    sku: str
    name: str
    category_id: int
    cost_price: float = 0.0
    selling_price: float = 0.0
    unit: str = "pcs"
    reorder_level: float = 5.0
    location_bin: Optional[str] = None

class PartUpdate(BaseModel):
    name: Optional[str] = None
    category_id: Optional[int] = None
    cost_price: Optional[float] = None
    selling_price: Optional[float] = None
    unit: Optional[str] = None
    reorder_level: Optional[float] = None
    location_bin: Optional[str] = None

class StockAdjust(BaseModel):
    warehouse_id: int
    quantity_change: float
    type: str # 'in', 'out', 'adjustment'
    reference: Optional[str] = None

# ─── Categories & Warehouses ──────────────────────────────────────────────────

@router.get("/categories")
def list_categories(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return [c.to_dict() for c in db.query(Category).filter(Category.is_active == True).all()]

@router.get("/warehouses")
def list_warehouses(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return [w.to_dict() for w in db.query(Warehouse).filter(Warehouse.is_active == True).all()]

# ─── Parts ────────────────────────────────────────────────────────────────────

@router.get("/parts")
def list_parts(
    search: Optional[str] = None,
    category_id: Optional[int] = None,
    status: Optional[str] = None, # 'low_stock' or 'ok'
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Part).filter(Part.is_active == True)
    
    if search:
        query = query.filter(or_(Part.name.ilike(f"%{search}%"), Part.sku.ilike(f"%{search}%")))
    if category_id:
        query = query.filter(Part.category_id == category_id)

    parts = query.offset(skip).limit(limit).all()
    
    results = [p.to_dict() for p in parts]
    if status:
        results = [r for r in results if r["status"] == status]
        
    return {"total": query.count(), "items": results}

@router.post("/parts")
def create_part(
    data: PartCreate, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(require_roles("super_admin", "admin", "manager", "staff"))
):
    if db.query(Part).filter(Part.sku == data.sku).first():
        raise HTTPException(status_code=400, detail="SKU already exists")
    
    if not db.query(Category).filter(Category.id == data.category_id).first():
        raise HTTPException(status_code=400, detail="Category not found")

    part = Part(**data.model_dump())
    db.add(part)
    db.flush() # flush to get part.id
    
    # Initialize stock levels to 0 for all active warehouses
    warehouses = db.query(Warehouse).filter(Warehouse.is_active == True).all()
    for w in warehouses:
        sl = StockLevel(part_id=part.id, warehouse_id=w.id, quantity=0)
        db.add(sl)
        
    db.commit()
    db.refresh(part)
    return part.to_dict()

@router.get("/parts/{part_id}")
def get_part(part_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    part = db.query(Part).filter(Part.id == part_id).first()
    if not part:
        raise HTTPException(status_code=404, detail="Part not found")
    
    result = part.to_dict()
    
    # Add warehouse breakdown
    stock_breakdown = []
    for sl in part.stock_levels:
        stock_breakdown.append({
            "warehouse": sl.warehouse.name,
            "warehouse_id": sl.warehouse_id,
            "quantity": sl.quantity
        })
    result["stock_breakdown"] = stock_breakdown
    
    return result


@router.put("/parts/{part_id}")
def update_part(
    part_id: int,
    data: PartUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin", "manager", "staff"))
):
    part = db.query(Part).filter(Part.id == part_id).first()
    if not part:
        raise HTTPException(status_code=404, detail="Part not found")

    if data.category_id is not None:
        if not db.query(Category).filter(Category.id == data.category_id).first():
            raise HTTPException(status_code=400, detail="Category not found")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(part, key, value)

    db.commit()
    db.refresh(part)
    return part.to_dict()


@router.delete("/parts/{part_id}")
def delete_part(
    part_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin", "manager"))
):
    part = db.query(Part).filter(Part.id == part_id).first()
    if not part:
        raise HTTPException(status_code=404, detail="Part not found")
    part.is_active = False
    db.commit()
    return {"message": f"Part '{part.name}' has been archived"}


# ─── Stock Adjustments ────────────────────────────────────────────────────────

@router.post("/parts/{part_id}/adjust")
def adjust_stock(
    part_id: int, 
    data: StockAdjust, 
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin", "manager", "staff"))
):
    part = db.query(Part).filter(Part.id == part_id).first()
    if not part:
        raise HTTPException(status_code=404, detail="Part not found")

    sl = db.query(StockLevel).filter(
        StockLevel.part_id == part_id, 
        StockLevel.warehouse_id == data.warehouse_id
    ).first()
    
    if not sl:
        raise HTTPException(status_code=404, detail="Stock level tracking not found for this warehouse")

    if data.type == 'out' and sl.quantity < abs(data.quantity_change):
        raise HTTPException(status_code=400, detail="Insufficient stock")

    # Ensure out means negative change, in means positive
    change = abs(data.quantity_change)
    if data.type == 'out':
        change = -change
        
    sl.quantity += change
    
    movement = StockMovement(
        part_id=part_id,
        warehouse_id=data.warehouse_id,
        user_id=current_user.id,
        type=data.type,
        quantity=change,
        reference=data.reference
    )
    db.add(movement)
    db.commit()
    
    return {"message": "Stock adjusted successfully", "new_quantity": sl.quantity}

# ─── Movements Log ────────────────────────────────────────────────────────────

@router.get("/movements")
def list_movements(
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    movements = db.query(StockMovement).order_by(StockMovement.created_at.desc()).limit(limit).all()
    
    results = []
    for m in movements:
        results.append({
            "id": m.id,
            "part": m.part.name,
            "sku": m.part.sku,
            "type": m.type,
            "quantity": m.quantity,
            "reference": m.reference,
            "created_at": m.created_at.isoformat()
        })
    return results
