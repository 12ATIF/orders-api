'use strict';

const { body } = require('express-validator');

const ORDER_STATUSES = ['pending', 'processing', 'completed', 'cancelled'];

const validateCreateOrder = [
    body('items')
        .notEmpty().withMessage('Order items are required.')
        .isArray({ min: 1 }).withMessage('Items must be a non-empty array.'),

    body('items.*.product_id')
        .notEmpty().withMessage('Each item must have a product_id.')
        .isInt({ min: 1 }).withMessage('product_id must be a positive integer.')
        .toInt(),

    body('items.*.quantity')
        .notEmpty().withMessage('Each item must have a quantity.')
        .isInt({ min: 1 }).withMessage('Quantity must be a positive integer.')
        .toInt(),
];

const validateUpdateStatus = [
    body('status')
        .notEmpty().withMessage('Status is required.')
        .isIn(ORDER_STATUSES).withMessage(`Status must be one of: ${ORDER_STATUSES.join(', ')}.`),
];

module.exports = { validateCreateOrder, validateUpdateStatus };
