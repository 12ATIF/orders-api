'use strict';

/**
 * Send a successful JSON response.
 * @param {import('express').Response} res
 * @param {object} options
 * @param {string} options.message
 * @param {any} [options.data]
 * @param {number} [options.statusCode]
 */
const sendSuccess = (res, { message, data = null, statusCode = 200 }) => {
    const response = {
        success: true,
        message,
    };

    if (data !== null) {
        response.data = data;
    }

    return res.status(statusCode).json(response);
};

/**
 * Send an error JSON response.
 * @param {import('express').Response} res
 * @param {object} options
 * @param {string} options.message
 * @param {string} [options.errorCode]
 * @param {number} [options.statusCode]
 */
const sendError = (res, { message, errorCode = 'ERROR', statusCode = 500 }) => {
    return res.status(statusCode).json({
        success: false,
        message,
        error: {
            code: errorCode,
        },
    });
};

module.exports = { sendSuccess, sendError };
