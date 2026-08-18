'use strict';

const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

/**
 * Middleware: authenticateToken
 * Verifies the Bearer JWT from the Authorization header.
 * Sets req.user with the decoded payload on success.
 */
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(new AppError('Access token is required.', 401, 'TOKEN_MISSING'));
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
        return next(new AppError('Access token is required.', 401, 'TOKEN_MISSING'));
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return next(new AppError('Access token has expired.', 401, 'TOKEN_EXPIRED'));
        }
        if (error.name === 'JsonWebTokenError') {
            return next(new AppError('Access token is invalid.', 401, 'TOKEN_INVALID'));
        }
        return next(new AppError('Token verification failed.', 401, 'TOKEN_VERIFICATION_FAILED'));
    }
};

module.exports = { authenticateToken };
