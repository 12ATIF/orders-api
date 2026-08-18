'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/user.repository');
const AppError = require('../utils/AppError');

const BCRYPT_ROUNDS = 12;

/**
 * Generate a signed JWT for a user.
 * Payload: id, name, email — NO password, NO sensitive data.
 * @param {{ id: number, name: string, email: string }} user
 * @returns {string}
 */
const generateToken = (user) => {
    return jwt.sign(
        { id: user.id, name: user.name, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
};

/**
 * Register a new user.
 * Hashes password before storing.
 * @param {{ name: string, email: string, password: string }} data
 * @returns {Promise<{ user: object, token: string }>}
 */
const register = async ({ name, email, password }) => {
    // Check email uniqueness
    const existing = await userRepository.findByEmail(email);
    if (existing) {
        throw new AppError('Email is already registered.', 409, 'EMAIL_ALREADY_EXISTS');
    }

    // Hash password — NEVER store plaintext
    const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const created = await userRepository.create({ name, email, password: hashedPassword });

    const token = generateToken(created);

    return {
        user: {
            id: created.id,
            name: created.name,
            email: created.email,
        },
        token,
    };
};

/**
 * Authenticate user by email and password.
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<{ user: object, token: string }>}
 */
const login = async ({ email, password }) => {
    // Fetch user WITH password (needed for comparison only)
    const user = await userRepository.findByEmail(email);

    // Use a generic message to prevent user enumeration
    if (!user) {
        throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
        throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const token = generateToken(user);

    return {
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
        },
        token,
    };
};

/**
 * Get authenticated user's profile (no password returned).
 * @param {number} userId
 * @returns {Promise<object>}
 */
const getMe = async (userId) => {
    const user = await userRepository.findById(userId);
    if (!user) {
        throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
    }
    return user;
};

module.exports = { register, login, getMe };
