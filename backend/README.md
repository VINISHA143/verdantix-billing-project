# Verdantix Billing API

FastAPI backend using relational SQL tables through SQLModel/SQLAlchemy. Users, customers, products, suppliers, invoices, payments, purchases, inventory adjustments, and business settings have separate typed tables. Invoice and purchase line items use child tables. Rows are scoped to the signed-in user.

MySQL is the default database. SQLite is available only as a local fallback.

## Start with MySQL

1. Install Python 3.11+ and MySQL Server.
2. In MySQL Workbench or a MySQL prompt, create the schema and an app user (change the example password):

   ```sql
   CREATE DATABASE verdantix CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'verdantix_app'@'localhost' IDENTIFIED BY 'replace-with-a-strong-password';
   GRANT ALL PRIVILEGES ON verdantix.* TO 'verdantix_app'@'localhost';
   ```

3. Copy `.env.example` to `.env` and set `DATABASE_URL` to match the MySQL username and password. Set a private `SECRET_KEY` too.
4. In PowerShell in the `backend` folder, run:

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   uvicorn app.main:app --reload
   ```

5. Open `http://127.0.0.1:8000/api/docs` for the API guide. Tables are created in the configured database when the API starts.

For a quick SQLite experiment, set `DATABASE_URL=sqlite:///./verdantix.db` in `.env`. This creates a local database file instead of using MySQL.

## Endpoints

- `GET /health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me` (bearer token required)
- `GET /api/records/{resource}` (bearer token required)
- `POST /api/records/{resource}` (bearer token required)
- `PUT /api/records/{resource}` (replaces one user's collection)
- `PUT /api/records/{resource}/{id}` (updates one row)
- `DELETE /api/records/{resource}/{id}` (deletes one row)

Supported resources: `customers`, `products`, `suppliers`, `purchases`, `invoices`, `payments`, `inventory-adjustments`, and `business-settings`.

The React login, registration screens, and billingStore are connected. The browser keeps a per-account cache and syncs it with the API. Sales, purchase, payment, and stock changes still sync as separate collection requests; add transactional domain endpoints and database migrations before production use. Do not commit `.env` or use the development secret in a deployed environment.
