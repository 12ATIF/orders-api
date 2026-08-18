'use strict';

const AppError = require('../utils/AppError');

/**
 * Centralized Error Handler Middleware.
 * Formats all errors into a consistent JSON response shape.
 */
// eslint-disable-next-line no-unused-vars
const errorMiddleware = (err, req, res, next) => {
    const isProd = process.env.NODE_ENV === 'production';

    // Log full error in non-production
    if (!isProd) {
        console.error('[ERROR]', err);
    } else {
        // In production, only log operational errors briefly
        if (!err.isOperational) {
            console.error('[FATAL]', err.message);
        }
    }

    // Express-validator errors
    if (err.type === 'VALIDATION_ERROR' && Array.isArray(err.errors)) {
        return res.status(422).json({
            success: false,
            message: 'Validation failed.',
            error: {
                code: 'VALIDATION_ERROR',
                details: err.errors,
            },
        });
    }

    // Operational errors (AppError instances)
    if (err.isOperational) {
        return res.status(err.statusCode).json({
            success: false,
            message: err.message,
            error: {
                code: err.errorCode,
            },
        });
    }

    // MySQL errors
    if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
            success: false,
            message: 'A record with this data already exists.',
            error: { code: 'DUPLICATE_ENTRY' },
        });
    }

    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
        return res.status(409).json({
            success: false,
            message: 'Cannot delete: this record is referenced by other data.',
            error: { code: 'REFERENCE_CONSTRAINT' },
        });
    }

    // JSON parse error (malformed body)
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            success: false,
            message: 'Invalid JSON in request body.',
            error: { code: 'INVALID_JSON' },
        });
    }

    // Request too large
    if (err.type === 'entity.too.large') {
        return res.status(413).json({
            success: false,
            message: 'Request body too large.',
            error: { code: 'PAYLOAD_TOO_LARGE' },
        });
    }

    // Unknown / programming errors
    return res.status(500).json({
        success: false,
        message: isProd ? 'An unexpected error occurred.' : err.message,
        error: {
            code: 'INTERNAL_SERVER_ERROR',
        },
    });
};

module.exports = errorMiddleware;
