from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, Enum
from sqlalchemy.orm import relationship
from app.core.database import Base

class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    code = Column(String(50), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)

    parts = relationship("Part", back_populates="category")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "code": self.code,
            "description": self.description,
            "is_active": self.is_active,
        }

class Warehouse(Base):
    __tablename__ = "warehouses"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    location = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)

    stock_levels = relationship("StockLevel", back_populates="warehouse")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "location": self.location,
            "is_active": self.is_active,
        }

class Part(Base):
    __tablename__ = "parts"

    id = Column(Integer, primary_key=True, index=True)
    sku = Column(String(100), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False, index=True)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=False)
    
    cost_price = Column(Float, default=0.0)
    selling_price = Column(Float, default=0.0)
    unit = Column(String(50), default="pcs")
    reorder_level = Column(Float, default=5.0)
    
    location_bin = Column(String(100), nullable=True) # E.g., A1-B2
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    category = relationship("Category", back_populates="parts")
    stock_levels = relationship("StockLevel", back_populates="part", cascade="all, delete-orphan")
    movements = relationship("StockMovement", back_populates="part", cascade="all, delete-orphan")

    def to_dict(self):
        total_stock = sum(sl.quantity for sl in self.stock_levels)
        return {
            "id": self.id,
            "sku": self.sku,
            "name": self.name,
            "category": self.category.name if self.category else None,
            "category_id": self.category_id,
            "cost_price": self.cost_price,
            "selling_price": self.selling_price,
            "unit": self.unit,
            "reorder_level": self.reorder_level,
            "location_bin": self.location_bin,
            "is_active": self.is_active,
            "total_stock": total_stock,
            "status": "low_stock" if total_stock <= self.reorder_level else "ok",
        }

class StockLevel(Base):
    __tablename__ = "stock_levels"

    id = Column(Integer, primary_key=True, index=True)
    part_id = Column(Integer, ForeignKey("parts.id"), nullable=False)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    quantity = Column(Float, default=0.0)
    last_updated = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    part = relationship("Part", back_populates="stock_levels")
    warehouse = relationship("Warehouse", back_populates="stock_levels")

class StockMovement(Base):
    __tablename__ = "stock_movements"

    id = Column(Integer, primary_key=True, index=True)
    part_id = Column(Integer, ForeignKey("parts.id"), nullable=False)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True) # Who made the change
    
    type = Column(String(50), nullable=False) # 'in', 'out', 'adjustment'
    quantity = Column(Float, nullable=False)
    reference = Column(String(255), nullable=True) # Order ID, PO ID, or Reason
    
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    part = relationship("Part", back_populates="movements")
