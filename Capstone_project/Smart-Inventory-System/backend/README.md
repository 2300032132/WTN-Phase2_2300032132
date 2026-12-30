# Smart Inventory and Warehouse Management System (StockFlow)

A full-stack college capstone project built with **Spring Boot 4 (Java 21)**, **MySQL**, **React 19 + Vite**, **Axios**, **React Router DOM**, **Lucide React**, and **Recharts**.

> **Architecture Note:** The backend is cleanly modularized into domain modules (`Auth`, `Product`/`Category`, `Supplier`, `Warehouse`, `Inventory`/`StockMovement`, `PurchaseOrder`, `Notification`, `Dashboard`/`Reports`) with an event-driven `InventoryEventListener` using Spring `ApplicationEvents`. It runs as a single Spring Boot application for reliability on 8 GB RAM laptops. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the honest microservices + Kafka migration plan.

---

## Project Structure

```text
Smart-Inventory-System/
├── backend/              # Spring Boot 4.2.1 (Java 21, Maven, JPA, Security + JWT, OpenAPI)
├── frontend/             # React 19 + Vite + React Router + Recharts + Lucide React
├── database/
│   ├── schema.sql        # Complete MySQL schema for inventory_db
│   └── sample_data.sql   # Optional sample warehouses, suppliers, products & alerts
└── docs/
    └── ARCHITECTURE.md   # Current architecture, workflows, and microservices/Kafka plan
```

---

## 1. Prerequisites & Setup

1. **Java 21**, **Node.js 20+**, and **MySQL 8/9** (`MySQL90` service).
2. **Start MySQL** (if stopped):
   - Open Windows **Services** (`services.msc`) → right-click **MySQL90** → **Start**, **OR**
   - Run PowerShell **as Administrator**:
     ```powershell
     Start-Service MySQL90
     ```
3. *(Optional)* Run [database/schema.sql](database/schema.sql) in MySQL Workbench. (Hibernate `ddl-auto=update` with `createDatabaseIfNotExist=true` will also create `inventory_db` and tables automatically.)

---

## 2. Running the Backend

Configure DB/JWT via environment variables if desired (defaults are in `backend/src/main/resources/application.properties`):
- `DB_URL` (default `jdbc:mysql://localhost:3306/inventory_db?...`)
- `DB_USERNAME` (default `root`)
- `DB_PASSWORD` (your local MySQL root password)
- `JWT_SECRET` (at least 32 characters)

Start Spring Boot (lean memory flags recommended for 8 GB RAM machines):
```powershell
cd D:\Smart-Inventory-System\backend
$env:MAVEN_OPTS="-Xmx384m"
.\mvnw.cmd spring-boot:run -Dspring-boot.run.jvmArguments="-Xmx384m"
```

- API Base URL: `http://localhost:8080/api`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Health Check: `http://localhost:8080/api/health`

*(Optional)* After starting the backend once, run [database/sample_data.sql](database/sample_data.sql) in MySQL Workbench to load demo categories, warehouses, suppliers, products, and initial low-stock alerts.

---

## 3. Running the Frontend

```powershell
cd D:\Smart-Inventory-System\frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

Environment file (`frontend/.env`):
```env
VITE_API_BASE_URL=http://localhost:8080/api
```

---

## 4. Seeded Demo Accounts (Created Automatically on First Start)

| Role | Email | Password | Permissions |
| --- | --- | --- | --- |
| **ADMIN** | `admin@stockflow.local` | `Admin@123` | Full CRUD on catalog/suppliers/warehouses, approve/cancel/delete POs, manage users & roles, resolve/delete alerts |
| **EMPLOYEE** | `employee@stockflow.local` | `Employee@123` | View catalog & reports, record stock inward/outward, request POs, mark approved POs received, manage own profile |

---

## 5. Key Business Workflow (Low Stock → Replenishment)

1. Product stock drops to or below `minStockLevel` via a Stock **OUTWARD** transaction.
2. Backend publishes `StockThresholdAlertEvent` → creates a `LOW_STOCK` / `OUT_OF_STOCK` notification in MySQL.
3. User opens **Low Stock Alerts** or **Dashboard** and clicks **Create PO** (pre-fills product & suggested quantity).
4. PO is created in `PENDING` status (**stock does NOT change**).
5. Admin clicks **Approve** (`APPROVED`) (**stock still does NOT change**).
6. When goods physically arrive, user clicks **Mark Received**:
   - Atomically executes a Stock **INWARD** movement linked to the PO number
   - Updates `products.quantity` and warehouse `inventory.quantity`
   - Auto-resolves open low-stock alerts via `StockReplenishedEvent`
   - Marks PO as `RECEIVED` (cannot be received twice or cancelled)

---

## 6. Running Automated Tests

Tests run against an isolated in-memory **H2** database (MySQL compatibility mode) via the `test` profile:

```powershell
cd D:\Smart-Inventory-System\backend
$env:MAVEN_OPTS="-Xmx384m"
.\mvnw.cmd test -DargLine="-Xmx384m"
```

Frontend production build & lint:
```powershell
cd D:\Smart-Inventory-System\frontend
npm run build
npm run lint
```
