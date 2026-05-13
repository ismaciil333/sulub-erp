import os
import sys
import pandas as pd
from sqlalchemy.orm import Session

# Add the parent directory to sys.path so we can import the app modules
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.core.database import SessionLocal
from app.models.user import User
from app.models.inventory import Part, Category, Warehouse, StockMovement, StockLevel

def run_import():
    db: Session = SessionLocal()
    
    # Get defaults
    default_warehouse = db.query(Warehouse).filter_by(name="Main Warehouse Jigjiga").first()
    if not default_warehouse:
        default_warehouse = Warehouse(name="Main Warehouse Jigjiga", location="Jigjiga")
        db.add(default_warehouse)
        db.commit()
        db.refresh(default_warehouse)

    default_category = db.query(Category).filter_by(name="Uncategorized").first()
    if not default_category:
        default_category = Category(name="Uncategorized", code="UNC", description="Imported without category")
        db.add(default_category)
        db.commit()
        db.refresh(default_category)

    # Read Excel file
    try:
        df = pd.read_excel("sparepart_alaab.xlsx", header=None)
    except Exception as e:
        print(f"Error reading Excel file: {e}")
        return

    added_count = 0
    updated_count = 0
    skipped_count = 0

    print(f"Found {len(df)} rows to process. Starting import...")

    for index, row in df.iterrows():
        # Clean data
        vals = [str(x).strip() for x in row.values if not pd.isna(x)]
        if len(vals) < 2:
            skipped_count += 1
            continue
            
        sku = vals[0]
        try:
            quantity = float(vals[1])
        except ValueError:
            skipped_count += 1
            continue

        # Check if part exists
        part = db.query(Part).filter_by(sku=sku).first()
        
        if part:
            # Skip if it already exists, or you could update stock here.
            # We'll just update the stock.
            updated_count += 1
        else:
            # Create new part
            part = Part(
                sku=sku,
                name=f"Part {sku}",
                category_id=default_category.id,
                unit="pcs",
                cost_price=0.0,
                selling_price=0.0,
                reorder_level=2
            )
            db.add(part)
            db.commit()
            db.refresh(part)
            added_count += 1

        # Adjust stock if quantity > 0
        current_stock = sum(sl.quantity for sl in part.stock_levels)
        if quantity > 0 and current_stock == 0:
            stock_level = db.query(StockLevel).filter_by(
                part_id=part.id, warehouse_id=default_warehouse.id
            ).first()

            if not stock_level:
                stock_level = StockLevel(
                    part_id=part.id, 
                    warehouse_id=default_warehouse.id, 
                    quantity=quantity
                )
                db.add(stock_level)
            else:
                stock_level.quantity += quantity

            movement = StockMovement(
                part_id=part.id,
                warehouse_id=default_warehouse.id,
                type="in",
                quantity=quantity,
                reference="Initial Excel Import"
            )
            db.add(movement)
            db.commit()

    print("\n=== IMPORT COMPLETE ===")
    print(f"Added new parts: {added_count}")
    print(f"Updated existing parts: {updated_count}")
    print(f"Skipped invalid rows: {skipped_count}")

if __name__ == "__main__":
    run_import()
