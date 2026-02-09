# APTi_WFM_SaaS

Monorepo with a Django backend and a React (Vite) frontend.

## Prerequisites
- Python 3.11+
- Node.js 20+
- PostgreSQL (local dev)

## Backend (Django)
1. Create `backend/.env` from `backend/.env.example`.
2. Install dependencies:
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```
3. Run migrations and start the server:
```bash
python manage.py migrate
python manage.py runserver
```

## Frontend (React + Vite)
1. Create `frontend/.env` from `frontend/.env.example`.
2. Install dependencies and start dev server:
```bash
cd frontend
npm install
npm run dev
```

## Default Local URLs
- Backend: `http://127.0.0.1:8000`
- Frontend: `http://127.0.0.1:5173`
