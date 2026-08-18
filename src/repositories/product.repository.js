'use strict';

const pool = require('../config/database');

/**
 * Product Repository
 * All database operations for the products table.
 */

/**
 * Get all products with optional search and pagination.
 * @param {{ page: number, limit: number, search?: string }} options
 * @returns {Promise<{ data: object[], total: number }>}
 */
const findAll = async ({ page = 1, limit = 10, search = '' }) => {
    const offset = (page - 1) * limit;
    const params = [];
    let whereClause = '';

    if (search) {
        whereClause = 'WHERE name LIKE ? OR description LIKE ?';
        const searchTerm = `%${search}%`;
        params.push(searchTerm, searchTerm);
    }

    const countSql = `SELECT COUNT(*) AS total FROM products ${whereClause}`;
    const [countRows] = await pool.execute(countSql, params);
    const total = countRows[0].total;

    // Use pool.query() for LIMIT/OFFSET — mysql2 prepared statements require
    // integer values; pool.query() handles type coercion correctly.
    const dataSql = `
        SELECT id, name, description, price, stock, created_at, updated_at
        FROM products
        ${whereClause}
        ORDER BY created_at DESC
        LIMIT ${parseInt(limit, 10)} OFFSET ${parseInt(offset, 10)}
    `;
    const [rows] = await pool.execute(dataSql, [...params]);

    return { data: rows, total };
};

/**
 * Find a product by ID.
 * @param {number} id
 * @returns {Promise<object|null>}
 */
const findById = async (id) => {
    const sql = `
        SELECT id, name, description, price, stock, created_at, updated_at
        FROM products
        WHERE id = ?
        LIMIT 1
    `;
    const [rows] = await pool.execute(sql, [id]);
    return rows[0] || null;
};

/**
 * Find a product by ID using an existing DB connection (for transactions).
 * @param {number} id
 * @param {import('mysql2/promise').Connection} conn
 * @returns {Promise<object|null>}
 */
const findByIdForUpdate = async (id, conn) => {
    const sql = `
        SELECT id, name, description, price, stock
        FROM products
        WHERE id = ?
        LIMIT 1
        FOR UPDATE
    `;
    const [rows] = await conn.execute(sql, [id]);
    return rows[0] || null;
};

/**
 * Create a new product.
 * @param {{ name: string, description?: string, price: number, stock: number }} data
 * @returns {Promise<object>}
 */
const create = async ({ name, description = null, price, stock }) => {
    const sql = `
        INSERT INTO products (name, description, price, stock)
        VALUES (?, ?, ?, ?)
    `;
    const [result] = await pool.execute(sql, [name, description, price, stock]);
    return findById(result.insertId);
};

/**
 * Update a product (full replace).
 * @param {number} id
 * @param {{ name: string, description?: string, price: number, stock: number }} data
 * @returns {Promise<object|null>}
 */
const update = async (id, { name, description = null, price, stock }) => {
    const sql = `
        UPDATE products
        SET name = ?, description = ?, price = ?, stock = ?
        WHERE id = ?
    `;
    const [result] = await pool.execute(sql, [name, description, price, stock, id]);
    if (result.affectedRows === 0) return null;
    return findById(id);
};

/**
 * Partially update a product.
 * @param {number} id
 * @param {object} fields
 * @returns {Promise<object|null>}
 */
const patch = async (id, fields) => {
    const allowedFields = ['name', 'description', 'price', 'stock'];
    const setClauses = [];
    const params = [];

    for (const field of allowedFields) {
        if (field in fields) {
            setClauses.push(`${field} = ?`);
            params.push(fields[field]);
        }
    }

    if (setClauses.length === 0) return findById(id);

    params.push(id);
    const sql = `UPDATE products SET ${setClauses.join(', ')} WHERE id = ?`;
    const [result] = await pool.execute(sql, params);
    if (result.affectedRows === 0) return null;
    return findById(id);
};

/**
 * Delete a product by ID.
 * @param {number} id
 * @returns {Promise<boolean>}
 */
const remove = async (id) => {
    const sql = `DELETE FROM products WHERE id = ?`;
    const [result] = await pool.execute(sql, [id]);
    return result.affectedRows > 0;
};

/**
 * Decrement stock by quantity (within a transaction).
 * @param {number} id
 * @param {number} quantity
 * @param {import('mysql2/promise').Connection} conn
 * @returns {Promise<void>}
 */
const decrementStock = async (id, quantity, conn) => {
    const sql = `
        UPDATE products
        SET stock = stock - ?
        WHERE id = ? AND stock >= ?
    `;
    const [result] = await conn.execute(sql, [quantity, id, quantity]);
    return result.affectedRows > 0;
};

/**
 * Increment stock by quantity (within a transaction — used for cancellations).
 * @param {number} id
 * @param {number} quantity
 * @param {import('mysql2/promise').Connection} conn
 * @returns {Promise<void>}
 */
const incrementStock = async (id, quantity, conn) => {
    const sql = `
        UPDATE products
        SET stock = stock + ?
        WHERE id = ?
    `;
    await conn.execute(sql, [quantity, id]);
};

module.exports = {
    findAll,
    findById,
    findByIdForUpdate,
    create,
    update,
    patch,
    remove,
    decrementStock,
    incrementStock,
};
