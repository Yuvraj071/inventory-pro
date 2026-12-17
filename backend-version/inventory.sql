-- InventoryPro database (MySQL Workbench)
CREATE DATABASE IF NOT EXISTS inventorypro;
USE inventorypro;

DROP TABLE IF EXISTS products, categories, suppliers, users;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(100) NOT NULL
);

CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description VARCHAR(200)
);

CREATE TABLE suppliers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100),
  phone VARCHAR(20)
);

CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  sku VARCHAR(20) NOT NULL UNIQUE,
  category_id INT NOT NULL,
  supplier_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 0,
  price DECIMAL(10,2) NOT NULL,
  reorder_level INT NOT NULL DEFAULT 10,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id),
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
);

-- Sample data (demo password only)
INSERT INTO users (email, password) VALUES ('admin@example.com', 'admin123');

INSERT INTO categories (name, description) VALUES
('Electronics', 'Electronic devices and cables'),
('Accessories', 'Computer and desk accessories'),
('Stationery', 'Everyday office supplies');

INSERT INTO suppliers (name, email, phone) VALUES
('TechSource', 'hello@techsource.example', '+91 98765 43210'),
('Paper House', 'sales@paperhouse.example', '+91 98765 12345'),
('WireWorld', 'contact@wireworld.example', '+91 98765 67890');

INSERT INTO products (name, sku, category_id, supplier_id, quantity, price) VALUES
('Epson EcoTank Printer', 'PRD-1001', 1, 1, 24, 14500),
('Wireless Keyboard',     'PRD-1002', 2, 1, 4, 1250),
('Notebook A4 Pack',      'PRD-1003', 3, 2, 86, 180),
('Wireless Mouse',        'PRD-1004', 2, 1, 6, 650),
('HDMI Cable 2m',         'PRD-1005', 1, 3, 3, 320),
('Blue Ball Pen (Pack)',  'PRD-1006', 3, 2, 120, 90);

UPDATE products SET reorder_level = 12 WHERE sku = 'PRD-1004';
UPDATE products SET reorder_level = 15 WHERE sku = 'PRD-1005';
UPDATE products SET created_at = NOW() - INTERVAL (id - 1) DAY WHERE id > 0;

-- Login check
SELECT * FROM users WHERE email = 'admin@example.com' AND password = 'admin123';

-- CREATE
INSERT INTO products (name, sku, category_id, supplier_id, quantity, price)
VALUES ('USB Drive 32GB', 'PRD-1007', 1, 1, 15, 400);

-- READ
SELECT p.name, p.sku, c.name AS category, s.name AS supplier, p.quantity, p.price
FROM products p
JOIN categories c ON p.category_id = c.id
JOIN suppliers s ON p.supplier_id = s.id;

-- UPDATE
UPDATE products SET quantity = 20 WHERE sku = 'PRD-1007';

-- DELETE
DELETE FROM products WHERE sku = 'PRD-1007';

-- Search and filter
SELECT * FROM products WHERE name LIKE '%Wireless%';
SELECT * FROM products WHERE category_id = 1;

-- Low stock alert
SELECT name, quantity, reorder_level FROM products WHERE quantity < reorder_level;

-- Stock summary report
SELECT c.name AS category,
       COUNT(p.id) AS product_types,
       SUM(p.quantity) AS total_units,
       SUM(p.quantity * p.price) AS stock_value
FROM categories c
JOIN products p ON p.category_id = c.id
GROUP BY c.id, c.name;
COMMIT;
SELECT * FROM inventorypro.products ORDER BY id DESC;