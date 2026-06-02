# TransitPro SPIMS

TransitPro Rwanda Ltd Spare Parts Inventory Management System for suppliers, spare parts, stock receipts, issued stock, and inventory reports.

## Project Structure

- `backend-project` - Node.js and Express API with session authentication.
- `frontend-project` - React frontend styled with Tailwind CSS.
- Database file for local zero-setup mode: `backend-project/data/TransitProDB.sqlite`.
- MySQL schema: `backend-project/database.sql`.

## ERD Summary

- `Supplier (id, SupplierName, Phone)`
- `SparePart (id, PartName, UnitPrice, QuantityInStock, SupplierId)`
- `StockIn (id, StockInDate, QuantityReceived, SparePartId)`
- `StockOut (id, StockOutDate, QuantityIssued, SparePartId)`
- `User (id, username, passwordHash)`

Relationships:

- One supplier has many spare parts.
- One spare part has many stock-in transactions.
- One spare part has many stock-out transactions.

## Authentication

- Users can register an account from the frontend.
- Passwords are hashed with bcrypt before storage.
- Login is session-based using an HTTP-only cookie.
- Logout destroys the server session and clears the cookie.
- Protected API responses use no-store headers so private pages are not reused after logout.

## Run The Project

Install dependencies in each folder:

```bash
cd backend-project
npm install
cp .env.example .env
npm run dev
```

In a second terminal:

```bash
cd frontend-project
npm install
npm run dev
```

Open `http://localhost:5173`.

For MySQL, create the database with `backend-project/database.sql`, then set `DB_DIALECT=mysql` in `backend-project/.env`.

## Main Features

- Register and login.
- Add, edit, delete, and view suppliers.
- Add, edit, delete, and view spare parts.
- Record stock received and stock issued.
- Prevent issuing more stock than available.
- Current stock report.
- Low stock report.
- Stock movement report.
