from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, Enum
import enum
from app.core.database import Base


class CustomerType(str, enum.Enum):
    individual = "individual"
    company = "company"
    fleet = "fleet"
    vip = "vip"


class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    phone = Column(String(50), nullable=True)
    email = Column(String(255), nullable=True, index=True)
    address = Column(Text, nullable=True)
    city = Column(String(100), nullable=True)
    customer_type = Column(Enum(CustomerType), default=CustomerType.individual)
    notes = Column(Text, nullable=True)
    outstanding_balance = Column(Float, default=0.0)
    total_purchases = Column(Float, default=0.0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "phone": self.phone,
            "email": self.email,
            "address": self.address,
            "city": self.city,
            "customer_type": self.customer_type.value if self.customer_type else "individual",
            "notes": self.notes,
            "outstanding_balance": self.outstanding_balance,
            "total_purchases": self.total_purchases,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
