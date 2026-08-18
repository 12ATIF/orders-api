'use strict';

const orderService = require('../services/order.service');
const { sendSuccess } = require('../utils/response');

/**
 * Order Controller
 * Handles HTTP req/res for order endpoints.
 */

/**
 * GET /api/v1/orders
 */
const getMyOrders = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = Math.min(parseInt(req.query.limit, 10) || 10, 100);
        const { status } = req.query;

        const result = await orderService.getMyOrders(req.user.id, { page, limit, status });

        return sendSuccess(res, {
            message: 'Orders retrieved successfully.',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/v1/orders/:id
 */
const getOrderById = async (req, res, next) => {
    try {
        const order = await orderService.getOrderById(req.params.id, req.user.id);

        return sendSuccess(res, {
            message: 'Order retrieved successfully.',
            data: { order },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/v1/orders
 */
const createOrder = async (req, res, next) => {
    try {
        const { items } = req.body;
        const order = await orderService.createOrder(req.user.id, items);

        return sendSuccess(res, {
            message: 'Order created successfully.',
            data: { order },
            statusCode: 201,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PATCH /api/v1/orders/:id/status
 */
const updateOrderStatus = async (req, res, next) => {
    try {
        const { status } = req.body;
        const order = await orderService.updateOrderStatus(req.params.id, status, req.user.id);

        return sendSuccess(res, {
            message: `Order status updated to "${status}".`,
            data: { order },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * DELETE /api/v1/orders/:id
 */
const cancelOrder = async (req, res, next) => {
    try {
        await orderService.cancelOrder(req.params.id, req.user.id);

        return sendSuccess(res, {
            message: 'Order cancelled successfully. Stock has been restored.',
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getMyOrders,
    getOrderById,
    createOrder,
    updateOrderStatus,
    cancelOrder,
};
