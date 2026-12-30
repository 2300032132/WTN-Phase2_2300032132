# Architecture & Microservices Migration Plan

## Current Architecture (Modular Monolith)

The running backend in `backend/` is a **single deployable Spring Boot 4.2.1 (Java 21) application** (`inventory-service`) backed by **MySQL** (`inventory_db`). It is **not** falsely deployed as separate microservice processes; instead, it enforces clean modular domain boundaries so each module can be extracted independently without rewriting business logic.

```text
React + Vite Frontend (http://localhost:5173)
              |  REST + JWT (Bearer Token)
              v
Spring Boot API (http://localhost:8080)
  ├── AuthModule          (/api/auth)             - JWT, BCrypt, Roles (ADMIN, EMPLOYEE)
  ├── ProductModule       (/api/products, /api/categories)
  ├── SupplierModule      (/api/suppliers)
  ├── WarehouseModule     (/api/warehouses)
  ├── InventoryModule     (/api/inventory, /api/stock)
  ├── PurchaseOrderModule (/api/purchase-orders)
  ├── NotificationModule  (/api/notifications)    - Event-driven alerts
  └── ReportingModule     (/api/dashboard, /api/reports)
              |
      Spring ApplicationEvents (in-process event bus)
              |
          MySQL 9 (inventory_db)
```

### Why a Modular Monolith Right Now?
On the development workstation (7.68 GB RAM, ~0.5 GB free RAM during prior `hs_err_pid*.log` crashes), running 7 independent Spring Boot JVMs + Eureka + Spring Cloud Gateway + Apache Kafka simultaneously would cause OutOfMemory crashes. Keeping one lean Spring Boot service with strict package boundaries, DTOs, transactions, and an event bus guarantees reliable evaluation and easy demos.

## Event-Driven Notification Flow
Currently implemented via Spring `ApplicationEventPublisher` + `InventoryEventListener`:
- `StockThresholdAlertEvent` → creates/updates `LOW_STOCK` or `OUT_OF_STOCK` notification in MySQL.
- `StockReplenishedEvent` → automatically resolves open alerts for that product and logs a `STOCK_REPLENISHED` event.
- `PurchaseOrderEvent` → logs `PENDING`, `APPROVED`, `CANCELLED`, and `RECEIVED` notifications.

## Purchase Order & Stock Integrity Workflow
1. Product stock falls to or below `minStockLevel` during an `OUTWARD` movement (or product update).
2. `StockThresholdAlertEvent` creates an active alert shown on the **Dashboard** and **Low Stock Alerts** page.
3. Admin/Employee creates a Purchase Order (`PENDING`) directly from the alert or PO page. **Inventory is NOT changed.**
4. Admin approves the PO (`APPROVED`). **Inventory is NOT changed.**
5. When goods arrive, Authorized user marks PO as **Received**. Inside a single `@Transactional` boundary:
   - Calls `StockMovementService.updateStock(..., "INWARD", qty, ...)`
   - Increments `products.quantity` and warehouse `inventory.quantity`
   - Writes an auditable `stock_movements` record linked to the PO number
   - Publishes `StockReplenishedEvent`, auto-resolving the low-stock alert
   - Transitions PO status to `RECEIVED` (cannot be received twice or cancelled)

## Target Microservices & Kafka Migration Plan

When deploying to a multi-container environment (e.g., Docker Compose / Kubernetes with 16+ GB RAM):

| Target Service | Extracted Package | Owned Tables | Kafka Topics |
| --- | --- | --- | --- |
| `auth-service` (8081) | `AuthController/Service`, `security/` | `users`, `roles` | `user-events` |
| `product-service` (8082) | `Product*`, `Category*` | `products`, `categories` | `product-events` |
| `supplier-service` (8083) | `Supplier*` | `suppliers` | — |
| `warehouse-service` (8084) | `Warehouse*` | `warehouses` | — |
| `inventory-service` (8085) | `Inventory*`, `StockMovement*` | `inventory`, `stock_movements` | **Produces** `stock-threshold-alerts`, `stock-replenished` |
| `purchase-order-service` (8086) | `PurchaseOrder*` | `purchase_orders`, `purchase_order_items` | **Produces** `purchase-order-events` |
| `notification-service` (8087) | `Notification*`, `event/` | `notifications` | **Consumes** `stock-threshold-alerts`, `stock-replenished`, `purchase-order-events` |
| `api-gateway` (8080) | Spring Cloud Gateway | — | Routes `/api/*`, validates JWT |
| `service-registry` (8761) | Netflix Eureka Server | — | Service discovery |

To switch events from Spring `ApplicationEventPublisher` to Kafka:
1. Add `spring-kafka` dependency and configure `spring.kafka.bootstrap-servers`.
2. Replace `eventPublisher.publishEvent(event)` calls with `kafkaTemplate.send("stock-threshold-alerts", event)`.
3. Replace `@EventListener` in `InventoryEventListener` with `@KafkaListener(topics = "stock-threshold-alerts", groupId = "notification-service")`.
