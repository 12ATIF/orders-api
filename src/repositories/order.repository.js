'use strict';

const pool = require('../config/database');

/**
 * Order Repository
 * All database operations for the orders and order_items tables.
 */

/**
 * Get all orders for a specific user with pagination and status filter.
 * @param {{ userId: number, page: number, limit: number, status?: string }} options
 * @returns {Promise<{ data: object[], total: number }>}
 */
const findAllByUser = async ({ userId, page = 1, limit = 10, status }) => {
    const offset = (page - 1) * limit;
    const params = [userId];
    let whereExtra = '';

    if (status) {
        whereExtra = 'AND o.status = ?';
        params.push(status);
    }

    const countSql = `
        SELECT COUNT(*) AS total
        FROM orders o
        WHERE o.user_id = ? ${whereExtra}
    `;
    const [countRows] = await pool.execute(countSql, params);
    const total = countRows[0].total;

    const dataSql = `
        SELECT o.id, o.order_number, o.status, o.total_amount, o.created_at, o.updated_at
        FROM orders o
        WHERE o.user_id = ? ${whereExtra}
        ORDER BY o.created_at DESC
        LIMIT ${parseInt(limit, 10)} OFFSET ${parseInt(offset, 10)}
    `;
    const [rows] = await pool.execute(dataSql, params);

    return { data: rows, total };
};

/**
 * Find an order by ID with its items and product names (for detail view).
 * @param {number} id
 * @returns {Promise<object|null>}
 */
const findByIdWithItems = async (id) => {
    const orderSql = `
        SELECT o.id, o.user_id, o.order_number, o.status, o.total_amount,
               o.created_at, o.updated_at,
               u.name AS user_name, u.email AS user_email
        FROM orders o
        INNER JOIN users u ON o.user_id = u.id
        WHERE o.id = ?
        LIMIT 1
    `;
    const [orderRows] = await pool.execute(orderSql, [id]);
    if (!orderRows[0]) return null;

    const order = orderRows[0];

    const itemsSql = `
        SELECT oi.id, oi.product_id, oi.quantity, oi.price, oi.subtotal,
               p.name AS product_name
        FROM order_items oi
        INNER JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = ?
        ORDER BY oi.id ASC
    `;
    const [itemRows] = await pool.execute(itemsSql, [id]);
    order.items = itemRows;

    return order;
};

/**
 * Find a single order by ID (without items).
 * @param {number} id
 * @returns {Promise<object|null>}
 */
const findById = async (id) => {
    const sql = `
        SELECT id, user_id, order_number, status, total_amount, created_at, updated_at
        FROM orders
        WHERE id = ?
        LIMIT 1
    `;
    const [rows] = await pool.execute(sql, [id]);
    return rows[0] || null;
};

/**
 * Create an order (within a transaction).
 * @param {{ userId: number, orderNumber: string, totalAmount: number }} data
 * @param {import('mysql2/promise').Connection} conn
 * @returns {Promise<number>} insertId
 */
const create = async ({ userId, orderNumber, totalAmount }, conn) => {
    const sql = `
        INSERT INTO orders (user_id, order_number, total_amount)
        VALUES (?, ?, ?)
    `;
    const [result] = await conn.execute(sql, [userId, orderNumber, totalAmount]);
    return result.insertId;
};

/**
 * Bulk insert order items (within a transaction).
 * @param {Array<{ orderId: number, productId: number, quantity: number, price: number, subtotal: number }>} items
 * @param {import('mysql2/promise').Connection} conn
 * @returns {Promise<void>}
 */
const createItems = async (items, conn) => {
    if (items.length === 0) return;

    const placeholders = items.map(() => '(?, ?, ?, ?, ?)').join(', ');
    const values = items.flatMap((item) => [
        item.orderId,
        item.productId,
        item.quantity,
        item.price,
        item.subtotal,
    ]);

    const sql = `
        INSERT INTO order_items (order_id, product_id, quantity, price, subtotal)
        VALUES ${placeholders}
    `;
    await conn.execute(sql, values);
};

/**
 * Update the status of an order (within a transaction).
 * @param {number} id
 * @param {string} status
 * @param {import('mysql2/promise').Connection} conn
 * @returns {Promise<boolean>}
 */
const updateStatus = async (id, status, conn) => {
    const sql = `UPDATE orders SET status = ? WHERE id = ?`;
    const [result] = await conn.execute(sql, [status, id]);
    return result.affectedRows > 0;
};

/**
 * Get items belonging to an order (used during cancellation for stock restoration).
 * @param {number} orderId
 * @param {import('mysql2/promise').Connection} conn
 * @returns {Promise<Array<{ product_id: number, quantity: number }>>}
 */
const findItemsByOrderId = async (orderId, conn) => {
    const sql = `
        SELECT product_id, quantity
        FROM order_items
        WHERE order_id = ?
    `;
    const [rows] = await conn.execute(sql, [orderId]);
    return rows;
};

module.exports = {
    findAllByUser,
    findByIdWithItems,
    findById,
    create,
    createItems,
    updateStatus,
    findItemsByOrderId,
};
