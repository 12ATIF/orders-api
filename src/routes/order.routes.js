'use strict';

const { Router } = require('express');
const orderController = require('../controllers/order.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { validateCreateOrder, validateUpdateStatus } = require('../validations/order.validation');
const { validateId } = require('../validations/param.validation');

const router = Router();

// All order routes require authentication
router.use(authenticateToken);

/**
 * GET /api/v1/orders
 * Get all orders for the authenticated user. Supports ?page, ?limit, ?status
 */
router.get('/', orderController.getMyOrders);

/**
 * GET /api/v1/orders/:id
 * Get a single order by ID (ownership enforced in service).
 */
router.get('/:id', validateId, validate, orderController.getOrderById);

/**
 * POST /api/v1/orders
 * Create a new order (atomic transaction).
 */
router.post(
    '/',
    validateCreateOrder,
    validate,
    orderController.createOrder
);

/**
 * PATCH /api/v1/orders/:id/status
 * Update order status with transition validation.
 */
router.patch(
    '/:id/status',
    validateId,
    validateUpdateStatus,
    validate,
    orderController.updateOrderStatus
);

/**
 * DELETE /api/v1/orders/:id
 * Cancel a pending order and restore stock.
 */
router.delete('/:id', validateId, validate, orderController.cancelOrder);

module.exports = router;
