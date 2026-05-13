import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.core.security import hash_password
from app.models.user import User, UserRole
from app.models.inventory import Warehouse, Category
from app.models.customer import Customer, CustomerType
from app.models.supplier import Supplier
from app.models.order import Order, OrderItem  # noqa: F401 — ensure tables created
from app.api import auth, inventory
from app.api import customers, suppliers, orders, dashboard

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("sulub-erp")


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    log.info("✅ Database tables ready")
    _seed_defaults()
    log.info("🚀 Sulub ERP backend started")
    yield
    log.info("Sulub ERP backend stopped")


def _seed_defaults():
    db = SessionLocal()
    try:
        # ── Users ──────────────────────────────────────────────────────────────
        if db.query(User).count() == 0:
            users = [
                User(username="admin", email="admin@sulub.et", full_name="System Administrator",
                     hashed_password=hash_password("admin1234"), role=UserRole.super_admin, is_active=True),
                User(username="manager", email="manager@sulub.et", full_name="Operations Manager",
                     hashed_password=hash_password("manager123"), role=UserRole.manager, is_active=True),
                User(username="sales1", email="sales@sulub.et", full_name="Ahmed Sulub",
                     hashed_password=hash_password("sales123"), role=UserRole.staff, is_active=True),
            ]
            db.add_all(users)
            log.info("🔑 Default users created")

        # ── Warehouses ─────────────────────────────────────────────────────────
        if db.query(Warehouse).count() == 0:
            warehouses = [
                Warehouse(name="Main Warehouse Jigjiga", location="Zone B, Jigjiga, Ethiopia"),
                Warehouse(name="Hargeisa Branch", location="26 June District, Hargeisa, Somaliland"),
            ]
            db.add_all(warehouses)
            log.info("🏭 Default warehouses created")

        # ── Categories ─────────────────────────────────────────────────────────
        if db.query(Category).count() == 0:
            cats = [
                Category(name="Engine Parts", code="ENG", description="Pistons, gaskets, belts, etc."),
                Category(name="Electrical", code="ELC", description="Alternators, batteries, sensors"),
                Category(name="Filters", code="FLT", description="Oil, air, fuel filters"),
                Category(name="Brakes & Suspension", code="BRK", description="Discs, pads, shocks"),
                Category(name="Tires & Wheels", code="TYR", description="All tire sizes"),
                Category(name="Transmission", code="TRN", description="Gearbox parts"),
                Category(name="Body Parts", code="BDY", description="Bumpers, mirrors, lights"),
                Category(name="Lubricants & Fluids", code="LUB", description="Engine oil, coolant"),
            ]
            db.add_all(cats)
            log.info("📂 Default categories created")

        # ── Suppliers ──────────────────────────────────────────────────────────
        if db.query(Supplier).count() == 0:
            suppliers = [
                Supplier(name="Al-Faris Auto Parts Dubai", contact_person="Khalid Al-Faris",
                         phone="+971501234567", email="khalid@alfaris.ae", country="UAE",
                         payment_terms="Net 30", outstanding_debt=0, total_purchased=145000),
                Supplier(name="Guangzhou Heavy Parts Co.", contact_person="Wang Wei",
                         phone="+862012345678", email="wangwei@gzparts.cn", country="China",
                         payment_terms="50% upfront, 50% on delivery", outstanding_debt=12000, total_purchased=320000),
                Supplier(name="Toyota Kenya Distributors", contact_person="John Mwangi",
                         phone="+254722334455", email="mwangi@toyotake.co.ke", country="Kenya",
                         payment_terms="Cash on delivery", outstanding_debt=0, total_purchased=87500),
                Supplier(name="Addis Ababa Spare Parts Hub", contact_person="Tesfaye Bekele",
                         phone="+251911223344", email="tesfaye@aaparts.et", country="Ethiopia",
                         payment_terms="Net 15", outstanding_debt=5500, total_purchased=62000),
            ]
            db.add_all(suppliers)
            log.info("🏢 Default suppliers created")

        # ── Customers ──────────────────────────────────────────────────────────
        if db.query(Customer).count() == 0:
            customers_data = [
                Customer(name="Abdi Hassan Transport", phone="+251911001122", city="Jigjiga",
                         customer_type=CustomerType.fleet, total_purchases=45000, outstanding_balance=0),
                Customer(name="Faisal Garage Workshop", phone="+251910334455", city="Jigjiga",
                         customer_type=CustomerType.company, total_purchases=28000, outstanding_balance=3500),
                Customer(name="Mohamed Ali", phone="+251910556677", city="Hargeisa",
                         customer_type=CustomerType.individual, total_purchases=12000, outstanding_balance=0),
                Customer(name="Somaliland Trucking Ltd.", phone="+252634112233", city="Hargeisa",
                         customer_type=CustomerType.fleet, total_purchases=95000, outstanding_balance=8000),
                Customer(name="Djibouti Logistics", phone="+25377223344", city="Djibouti",
                         customer_type=CustomerType.company, total_purchases=67000, outstanding_balance=0),
                Customer(name="Ahmed Cabdi Workshop", phone="+251911778899", city="Jigjiga",
                         customer_type=CustomerType.vip, total_purchases=155000, outstanding_balance=0),
            ]
            db.add_all(customers_data)
            log.info("👥 Default customers created")

        db.commit()
    finally:
        db.close()


# ─── App ──────────────────────────────────────────────────────────────────────

app = FastAPI(
    title="Sulub ERP API",
    description="Internal operations system — Sulub SpareParts",
    version="2.0.0",
    lifespan=lifespan,
    docs_url="/api/docs" if settings.ENVIRONMENT != "production" else None,
    redoc_url=None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Routers ──────────────────────────────────────────────────────────────────
app.include_router(auth.router, prefix="/api")
app.include_router(inventory.router, prefix="/api")
app.include_router(customers.router, prefix="/api")
app.include_router(suppliers.router, prefix="/api")
app.include_router(orders.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")


# ─── Health ───────────────────────────────────────────────────────────────────
@app.get("/health", tags=["system"])
def health():
    return {"status": "ok", "system": "Sulub ERP", "version": "2.0.0"}


@app.get("/", tags=["system"])
def root():
    return {
        "system": "Sulub ERP API",
        "version": "2.0.0",
        "docs": "/api/docs",
        "status": "operational",
        "modules": ["auth", "inventory", "orders", "customers", "suppliers", "dashboard"],
    }
