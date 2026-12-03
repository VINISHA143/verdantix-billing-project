# Verdantix Billing Management System

This package contains the React frontend and FastAPI backend. The backend uses separate relational tables for each billing module and MySQL by default. SQLite can be selected for a quick local experiment.

## 1. Prepare MySQL

Create the database and app user in MySQL Workbench or a MySQL prompt:

```sql
CREATE DATABASE verdantix CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'verdantix_app'@'localhost' IDENTIFIED BY 'replace-with-a-strong-password';
GRANT ALL PRIVILEGES ON verdantix.* TO 'verdantix_app'@'localhost';
```

Copy `backend/.env.example` to `backend/.env`, then change `DATABASE_URL` to the MySQL password you chose and set a private `SECRET_KEY`.

## 2. Start the backend

In a PowerShell terminal:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The API runs at `http://127.0.0.1:8000`; its guide is at `http://127.0.0.1:8000/api/docs`.

## 3. Start the frontend

Open a second PowerShell terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the local address Vite prints. Register in the app, then sign in. Billing data syncs to the database and stays cached per account in the browser.

For SQLite instead of MySQL, set `DATABASE_URL=sqlite:///./verdantix.db` in `backend/.env`.

## Current scope

The frontend build succeeds. Backend runtime still needs to be run on a computer with Python and MySQL installed. Sales, purchase, payment, and inventory changes currently sync separate SQL collections; transactional workflow endpoints and database migrations are still needed before production use.
