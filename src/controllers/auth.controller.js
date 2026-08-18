'use strict';

const authService = require('../services/auth.service');
const { sendSuccess } = require('../utils/response');

/**
 * Auth Controller
 * Handles HTTP req/res for authentication endpoints.
 */

/**
 * POST /api/v1/auth/register
 */
const register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;
        const result = await authService.register({ name, email, password });

        return sendSuccess(res, {
            message: 'Registration successful.',
            data: result,
            statusCode: 201,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/v1/auth/login
 */
const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const result = await authService.login({ email, password });

        return sendSuccess(res, {
            message: 'Login successful.',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/v1/auth/me
 */
const getMe = async (req, res, next) => {
    try {
        const user = await authService.getMe(req.user.id);

        return sendSuccess(res, {
            message: 'User profile retrieved.',
            data: { user },
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { register, login, getMe };
