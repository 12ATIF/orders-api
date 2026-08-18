'use strict';

const { body, param, query } = require('express-validator');

// Validate :id param (must be a positive integer)
const validateId = [
    param('id')
        .notEmpty().withMessage('ID is required.')
        .isInt({ min: 1 }).withMessage('ID must be a positive integer.')
        .toInt(),
];

// Validate pagination query params
const validatePagination = [
    query('page')
        .optional()
        .isInt({ min: 1 }).withMessage('Page must be a positive integer.')
        .toInt(),
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100.')
        .toInt(),
];

module.exports = { validateId, validatePagination };
