'use strict';

/**
 * 404 Not Found Handler.
 * Catches all unmatched routes.
 */
const notFoundMiddleware = (req, res) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.method} ${req.originalUrl} not found.`,
        error: {
            code: 'ROUTE_NOT_FOUND',
        },
    });
};

module.exports = notFoundMiddleware;
