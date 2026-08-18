'use strict';

const pool = require('../config/database');

/**
 * User Repository
 * All database operations for the users table.
 */

/**
 * Find a user by email address.
 * @param {string} email
 * @returns {Promise<object|null>}
 */
const findByEmail = async (email) => {
    const sql = `
        SELECT id, name, email, password, created_at, updated_at
        FROM users
        WHERE email = ?
        LIMIT 1
    `;
    const [rows] = await pool.execute(sql, [email]);
    return rows[0] || null;
};

/**
 * Find a user by their primary key ID.
 * @param {number} id
 * @returns {Promise<object|null>}
 */
const findById = async (id) => {
    const sql = `
        SELECT id, name, email, created_at, updated_at
        FROM users
        WHERE id = ?
        LIMIT 1
    `;
    const [rows] = await pool.execute(sql, [id]);
    return rows[0] || null;
};

/**
 * Create a new user.
 * @param {{ name: string, email: string, password: string }} data
 * @returns {Promise<{ id: number, name: string, email: string }>}
 */
const create = async ({ name, email, password }) => {
    const sql = `
        INSERT INTO users (name, email, password)
        VALUES (?, ?, ?)
    `;
    const [result] = await pool.execute(sql, [name, email, password]);

    return {
        id: result.insertId,
        name,
        email,
    };
};

module.exports = {
    findByEmail,
    findById,
    create,
};
