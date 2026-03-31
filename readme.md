# SalesAnalytics Intelligence

Backend-first analytics platform for sales data processing, BI insights, and revenue forecasting.

## Overview

This project provides a Django REST API for:

- User authentication with JWT
- Uploading and validating sales files (CSV/XLSX)
- Aggregated analytics (dashboard, summary, charts, records)
- Product clustering (K-means)
- Revenue forecasting (Linear/Ridge, Random Forest)

Frontend (React + Vite) is included as a client dashboard, featuring a React-based visualization suite to demystify complex data flows.

## Tech Stack

### Backend

- Python 3.11+
- Django 5
- Django REST Framework
- SimpleJWT
- Pandas, NumPy
- scikit-learn
- OpenPyXL
- SQLite (default)

### Frontend

- React + TypeScript + Vite
- TailwindCSS + shadcn/ui

## Project Structure

```text
SalesAnalytics-Intelligence/
|-- SalesAnalytics/           # Django project (API server)
|   |-- manage.py
|   |-- accounts/             # Auth and user APIs
|   |-- analysis/             # Upload, processing, analytics, clustering
|   |-- forecasting/          # Forecast services and APIs
|   `-- media/uploads/        # Uploaded files
|-- frontend/                 # React dashboard client
`-- readme.md
```

## Quick Start (Backend)

### 1. Go to backend directory

```bash
cd SalesAnalytics
```

### 2. Create and activate virtual environment

```bash
# Windows (PowerShell)
python -m venv .venv
.venv\Scripts\Activate.ps1

# macOS/Linux
python -m venv .venv
source .venv/bin/activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Migrate database

```bash
python manage.py migrate
```

### 5. Run server

```bash
python manage.py runserver
```

API base URL: `http://127.0.0.1:8000/`

## API Summary

Base path conventions:

- `/api/auth/` -> authentication and user management
- `/api/analysis/` -> upload, file management, dashboard/records/charts, export, clusters
- `/api/forecasting/` -> forecasting execution

Authentication:

- Public: login/register endpoints
- Protected: all other endpoints require `Authorization: Bearer <access_token>`

### Common Endpoints

- `POST /api/auth/token/`
- `POST /api/auth/register/`
- `GET /api/analysis/files/`
- `POST /api/analysis/upload/`
- `GET /api/analysis/dashboard/{file_id}/`
- `GET /api/analysis/records/{file_id}/`
- `GET /api/analysis/charts/{file_id}/`
- `GET /api/analysis/clusters/{file_id}/`
- `POST /api/forecasting/run/`

## Input Data Contract

Expected columns in uploaded CSV/XLSX:

- `Order_Date`
- `Product_Name`
- `Category`
- `Quantity`
- `Unit_Price`
- `Cost_Price`
- `Region`
- `Promotion` (optional)

Notes:

- Backend normalizes Vietnamese/English column aliases.
- Invalid rows are filtered during validation.
- Revenue and profit fields are computed and stored for analytics.

## Run Frontend (Optional)

```bash
cd frontend
npm install
npm run dev
```

Frontend default URL: `http://localhost:5173/`

## Development Notes

- Default DB is SQLite (`SalesAnalytics/db.sqlite3`).
- Uploaded files are stored under `SalesAnalytics/media/uploads/`.
- CORS is enabled for frontend-backend integration.

## Testing

```bash
cd SalesAnalytics
python manage.py test
```

## License

Internal/educational use unless a separate license is provided.
