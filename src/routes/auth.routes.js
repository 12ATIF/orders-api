'use strict';

const { Router } = require('express');
const authController = require('../controllers/auth.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { validateRegister, validateLogin } = require('../validations/auth.validation');

const router = Router();

/**
 * POST /api/v1/auth/register
 * Register a new user account.
 */
router.post(
    '/register',
    validateRegister,
    validate,
    authController.register
);

/**
 * POST /api/v1/auth/login
 * Login and receive a JWT token.
 */
router.post(
    '/login',
    validateLogin,
    validate,
    authController.login
);

/**
 * GET /api/v1/auth/me
 * Get the authenticated user's profile.
 */
router.get(
    '/me',
    authenticateToken,
    authController.getMe
);

module.exports = router;
