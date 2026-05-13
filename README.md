# Sulub ERP

A bilingual (English / Somali) minimalist Enterprise Resource Planning system for the logistics and inventory management of spare parts. Built with Next.js (Frontend) and FastAPI (Backend).

## Features

- **Full i18n Support**: Switch seamlessly between English and Somali. (Zero Norwegian text).
- **Inventory Management**: Track spare parts, categories, and warehouses.
- **Stock Adjustment**: Log movements and handle low-stock alerts.
- **Orders & CRM**: Track customers, suppliers, and active orders.
- **Minimalist UI**: Clean, premium design tailored for operational efficiency.

## Project Structure

```text
sulub-erp/
├── backend/            # FastAPI, SQLite, SQLAlchemy
│   ├── app/            # API routers, models, schemas
│   ├── requirements.txt
│   └── main.py         # App entrypoint
└── frontend/           # Next.js App Router, TailwindCSS, Zustand
    ├── src/
    │   ├── app/        # Pages and routing
    │   ├── components/ # Reusable UI
    │   └── i18n/       # Internationalization config and locales
    └── package.json
```

## Setup Instructions

### Backend (FastAPI)

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Run the API server:
   ```bash
   uvicorn main:app --reload --port 8000
   ```

### Frontend (Next.js)

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## Deployment
This project is configured for deployment on Lovable Cloud and Supabase (when migrated to Postgres).

## License
Proprietary / Closed Source
