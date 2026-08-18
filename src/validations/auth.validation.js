'use strict';

const { body } = require('express-validator');

const validateRegister = [
    body('name')
        .notEmpty().withMessage('Name is required.')
        .isString().withMessage('Name must be a string.')
        .trim()
        .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters.'),

    body('email')
        .notEmpty().withMessage('Email is required.')
        .isEmail().withMessage('Email must be a valid email address.')
        .normalizeEmail()
        .isLength({ max: 150 }).withMessage('Email must not exceed 150 characters.'),

    body('password')
        .notEmpty().withMessage('Password is required.')
        .isString().withMessage('Password must be a string.')
        .isLength({ min: 8 }).withMessage('Password must be at least 8 characters.')
        .isLength({ max: 72 }).withMessage('Password must not exceed 72 characters.')
        .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter.')
        .matches(/[0-9]/).withMessage('Password must contain at least one number.'),
];

const validateLogin = [
    body('email')
        .notEmpty().withMessage('Email is required.')
        .isEmail().withMessage('Email must be a valid email address.')
        .normalizeEmail(),

    body('password')
        .notEmpty().withMessage('Password is required.')
        .isString().withMessage('Password must be a string.'),
];

module.exports = { validateRegister, validateLogin };
