'use strict';

const { body } = require('express-validator');

const validateCreateProduct = [
    body('name')
        .notEmpty().withMessage('Product name is required.')
        .isString().withMessage('Product name must be a string.')
        .trim()
        .isLength({ min: 1, max: 150 }).withMessage('Product name must be between 1 and 150 characters.'),

    body('description')
        .optional({ nullable: true })
        .isString().withMessage('Description must be a string.')
        .trim(),

    body('price')
        .notEmpty().withMessage('Price is required.')
        .isFloat({ min: 0 }).withMessage('Price must be a non-negative number.')
        .toFloat(),

    body('stock')
        .notEmpty().withMessage('Stock is required.')
        .isInt({ min: 0 }).withMessage('Stock must be a non-negative integer.')
        .toInt(),
];

const validateUpdateProduct = [
    body('name')
        .optional()
        .isString().withMessage('Product name must be a string.')
        .trim()
        .isLength({ min: 1, max: 150 }).withMessage('Product name must be between 1 and 150 characters.'),

    body('description')
        .optional({ nullable: true })
        .isString().withMessage('Description must be a string.')
        .trim(),

    body('price')
        .optional()
        .isFloat({ min: 0 }).withMessage('Price must be a non-negative number.')
        .toFloat(),

    body('stock')
        .optional()
        .isInt({ min: 0 }).withMessage('Stock must be a non-negative integer.')
        .toInt(),
];

const validatePutProduct = [
    body('name')
        .notEmpty().withMessage('Product name is required.')
        .isString().withMessage('Product name must be a string.')
        .trim()
        .isLength({ min: 1, max: 150 }).withMessage('Product name must be between 1 and 150 characters.'),

    body('description')
        .optional({ nullable: true })
        .isString().withMessage('Description must be a string.')
        .trim(),

    body('price')
        .notEmpty().withMessage('Price is required.')
        .isFloat({ min: 0 }).withMessage('Price must be a non-negative number.')
        .toFloat(),

    body('stock')
        .notEmpty().withMessage('Stock is required.')
        .isInt({ min: 0 }).withMessage('Stock must be a non-negative integer.')
        .toInt(),
];

module.exports = { validateCreateProduct, validateUpdateProduct, validatePutProduct };
