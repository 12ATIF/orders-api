'use strict';

const { validationResult } = require('express-validator');

/**
 * Middleware: validate
 * Reads express-validator results and passes a structured error
 * to the centralized error handler if validation fails.
 */
const validate = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        const formatted = errors.array().map((e) => ({
            field: e.path,
            message: e.msg,
        }));

        const err = new Error('Validation failed.');
        err.type = 'VALIDATION_ERROR';
        err.errors = formatted;
        return next(err);
    }

    next();
};

module.exports = { validate };
