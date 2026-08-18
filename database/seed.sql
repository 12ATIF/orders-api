-- seed.sql

USE order_management;

-- ============================================================
-- USERS
-- Password menggunakan placeholder bcrypt hash.
-- Ganti hash berikut dengan bcrypt hash yang valid jika
-- aplikasi membutuhkan proses login sebenarnya.
-- ============================================================

INSERT INTO users (
    name,
    email,
    password
) VALUES
(
    'Admin Demo',
    'admin@example.com',
    '$2b$12$PLACEHOLDER_BCRYPT_HASH_ADMIN'
),
(
    'Budi Santoso',
    'budi@example.com',
    '$2b$12$PLACEHOLDER_BCRYPT_HASH_BUDI'
),
(
    'Siti Aminah',
    'siti@example.com',
    '$2b$12$PLACEHOLDER_BCRYPT_HASH_SITI'
);


-- ============================================================
-- PRODUCTS
-- ============================================================

INSERT INTO products (
    name,
    description,
    price,
    stock
) VALUES
(
    'Laptop Pro 14',
    'Laptop untuk kebutuhan kerja dan development.',
    12500000.00,
    10
),
(
    'Mechanical Keyboard',
    'Keyboard mechanical dengan koneksi USB.',
    850000.00,
    25
),
(
    'Wireless Mouse',
    'Mouse wireless untuk kebutuhan sehari-hari.',
    350000.00,
    40
),
(
    'Monitor 24 Inch',
    'Monitor Full HD 24 inch.',
    2100000.00,
    15
),
(
    'USB-C Hub',
    'USB-C hub dengan berbagai port konektivitas.',
    475000.00,
    30
);


-- ============================================================
-- ORDERS
-- ============================================================

INSERT INTO orders (
    user_id,
    order_number,
    status,
    total_amount
) VALUES
(
    1,
    'ORD-20260818-001',
    'completed',
    14200000.00
),
(
    2,
    'ORD-20260818-002',
    'processing',
    3300000.00
),
(
    3,
    'ORD-20260818-003',
    'pending',
    1175000.00
);


-- ============================================================
-- ORDER ITEMS
-- ============================================================
-- price merupakan snapshot harga product pada saat transaksi.
--
-- ORD-20260818-001
-- 1 x Laptop Pro 14        = 12,500,000
-- 2 x Mechanical Keyboard  =  1,700,000
-- Total                     = 14,200,000
--
-- ORD-20260818-002
-- 1 x Monitor 24 Inch       =  2,100,000
-- 2 x Wireless Mouse        =    700,000
-- 1 x USB-C Hub             =    500,000
-- Total                     =  3,300,000
--
-- ORD-20260818-003
-- 1 x Mechanical Keyboard   =    850,000
-- 1 x USB-C Hub             =    325,000
-- Total                     =  1,175,000
--
-- Catatan:
-- Harga pada order_items.price adalah snapshot harga transaksi,
-- bukan referensi dinamis ke products.price.

INSERT INTO order_items (
    order_id,
    product_id,
    quantity,
    price,
    subtotal
) VALUES

-- Order 1
(
    1,
    1,
    1,
    12500000.00,
    12500000.00
),
(
    1,
    2,
    2,
    850000.00,
    1700000.00
),

-- Order 2
(
    2,
    4,
    1,
    2100000.00,
    2100000.00
),
(
    2,
    3,
    2,
    350000.00,
    700000.00
),
(
    2,
    5,
    1,
    500000.00,
    500000.00
),

-- Order 3
(
    3,
    2,
    1,
    850000.00,
    850000.00
),
(
    3,
    5,
    1,
    325000.00,
    325000.00
);