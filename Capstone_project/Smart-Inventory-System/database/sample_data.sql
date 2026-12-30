-- ============================================================
-- Smart Inventory and Warehouse Management System (StockFlow)
-- Optional Sample Data Script (Run after starting backend once,
-- or after running schema.sql so default roles/users exist).
-- ============================================================

USE inventory_db;

INSERT IGNORE INTO categories (name, description, created_at) VALUES
('Electronics', 'Electronic devices, computers, and accessories', NOW()),
('Office Supplies', 'Stationery, paper, and office consumables', NOW()),
('Furniture', 'Desks, chairs, and warehouse shelving', NOW()),
('Packaging', 'Boxes, tape, pallets, and shipping materials', NOW()),
('Hardware', 'Tools, fasteners, and maintenance equipment', NOW());

INSERT IGNORE INTO warehouses (name, location, manager_name, contact_number, capacity, active, created_at, updated_at) VALUES
('Central Distribution Hub', 'Bengaluru, Karnataka', 'Arjun Mehta', '9845012345', 5000, TRUE, NOW(), NOW()),
('North Regional Depot', 'Gurugram, Haryana', 'Priya Nair', '9811023456', 3500, TRUE, NOW(), NOW()),
('West Port Facility', 'Pune, Maharashtra', 'Rohan Kulkarni', '9822034567', 4000, TRUE, NOW(), NOW());

INSERT IGNORE INTO suppliers (name, contact_person, email, phone, address, notes, created_at, updated_at) VALUES
('Apex Tech Distributors', 'Vikram Rao', 'sales@apextech.example', '9880112233', 'Electronic City Phase 1, Bengaluru', 'Primary electronics vendor', NOW(), NOW()),
('Metro Packaging Solutions', 'Sneha Iyer', 'orders@metropack.example', '9820445566', 'MIDC Chakan, Pune', 'Corrugated boxes and wrap', NOW(), NOW()),
('Prime Office Supplies', 'Karan Kapoor', 'supply@primeoffice.example', '9818778899', 'Sector 18, Gurugram', 'Bulk office consumables', NOW(), NOW());

INSERT IGNORE INTO products (name, sku, description, price, quantity, min_stock_level, category, created_at, updated_at) VALUES
('Wireless Barcode Scanner', 'ELEC-BAR-001', '2.4GHz handheld laser barcode scanner', 2499.00, 42, 15, 'Electronics', NOW(), NOW()),
('Thermal Label Printer', 'ELEC-PRT-002', '4x6 desktop shipping label printer', 6899.00, 6, 10, 'Electronics', NOW(), NOW()),
('Corrugated Box (Large)', 'PACK-BOX-010', 'Heavy duty 5-ply shipping cartons (pack of 10)', 850.00, 8, 20, 'Packaging', NOW(), NOW()),
('Stretch Wrap Film Roll', 'PACK-WRP-011', 'Industrial pallet stretch film 500mm', 620.00, 55, 15, 'Packaging', NOW(), NOW()),
('Ergonomic Mesh Chair', 'FURN-CHR-020', 'Adjustable lumbar office chair', 8500.00, 14, 5, 'Furniture', NOW(), NOW()),
('A4 Copier Paper (500 Sheets)', 'OFFC-PPR-030', '80 GSM multipurpose printer paper', 320.00, 0, 25, 'Office Supplies', NOW(), NOW()),
('Steel Pallet Rack Bolt Set', 'HARD-BLT-040', 'High-tensile galvanized fastener pack', 480.00, 18, 12, 'Hardware', NOW(), NOW()),
('USB-C Docking Station', 'ELEC-DOC-003', 'Dual-display 100W PD hub', 4599.00, 9, 10, 'Electronics', NOW(), NOW());

-- Link category_id references automatically
UPDATE products p
JOIN categories c ON LOWER(p.category) = LOWER(c.name)
SET p.category_id = c.id
WHERE p.category_id IS NULL;

-- Create initial low-stock / out-of-stock alerts matching sample stock levels
INSERT INTO notifications (type, severity, title, message, product_id, current_stock, min_stock_level, is_read, resolved, created_at)
SELECT
    IF(p.quantity = 0, 'OUT_OF_STOCK', 'LOW_STOCK'),
    IF(p.quantity = 0, 'CRITICAL', 'WARNING'),
    IF(p.quantity = 0, CONCAT('Out of Stock: ', p.name), CONCAT('Low Stock Alert: ', p.name)),
    CONCAT(p.name, ' (SKU: ', p.sku, ') has ', p.quantity, ' unit(s) available, at or below the minimum threshold of ', p.min_stock_level, '.'),
    p.id,
    p.quantity,
    p.min_stock_level,
    FALSE,
    FALSE,
    NOW()
FROM products p
WHERE p.quantity <= p.min_stock_level
  AND NOT EXISTS (
      SELECT 1 FROM notifications n
      WHERE n.product_id = p.id AND n.resolved = FALSE AND n.type IN ('LOW_STOCK', 'OUT_OF_STOCK')
  );
