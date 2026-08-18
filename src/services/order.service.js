'use strict';

const pool = require('../config/database');
const orderRepository = require('../repositories/order.repository');
const productRepository = require('../repositories/product.repository');
const AppError = require('../utils/AppError');
const { generateOrderNumber } = require('../utils/orderNumber');

/**
 * Order Service
 * Business logic and atomic transaction orchestration for orders.
 *
 * [ASSUMPTION] Status transition rules:
 *   - pending    → processing | cancelled
 *   - processing → completed  | cancelled
 *   - completed  → (no further transitions allowed)
 *   - cancelled  → (no further transitions allowed)
 *
 * [ASSUMPTION] Stock is restored when an order is cancelled (DELETE endpoint).
 *
 * [ASSUMPTION] All authenticated users can create/manage their own orders.
 *              There is no admin role in the database schema.
 */

const VALID_TRANSITIONS = {
    pending: ['processing', 'cancelled'],
    processing: ['completed', 'cancelled'],
    completed: [],
    cancelled: [],
};

/**
 * Get all orders belonging to the authenticated user.
 * @param {number} userId
 * @param {{ page?: number, limit?: number, status?: string }} query
 * @returns {Promise<object>}
 */
const getMyOrders = async (userId, { page = 1, limit = 10, status } = {}) => {
    const { data, total } = await orderRepository.findAllByUser({ userId, page, limit, status });

    return {
        orders: data,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};

/**
 * Get a single order by ID, enforcing ownership.
 * @param {number} id
 * @param {number} userId
 * @returns {Promise<object>}
 */
const getOrderById = async (id, userId) => {
    const order = await orderRepository.findByIdWithItems(id);

    if (!order) {
        throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }

    // Ownership check — users can only see their own orders
    if (order.user_id !== userId) {
        throw new AppError('You are not authorized to view this order.', 403, 'FORBIDDEN');
    }

    return order;
};

/**
 * Create a new order with full atomic transaction.
 *
 * Flow:
 *   1. Validate items array (deduplicate product IDs)
 *   2. BEGIN transaction
 *   3. FOR EACH item:
 *      a. SELECT product FOR UPDATE (row lock)
 *      b. Validate product exists
 *      c. Validate stock >= requested quantity
 *      d. Snapshot price from current product.price
 *      e. Calculate subtotal = price × quantity
 *   4. Calculate total_amount = sum of all subtotals
 *   5. Generate unique order_number
 *   6. INSERT order
 *   7. INSERT order_items (bulk)
 *   8. Decrement stock for each product
 *   9. COMMIT
 *  10. ROLLBACK on any failure
 *
 * @param {number} userId
 * @param {Array<{ product_id: number, quantity: number }>} items
 * @returns {Promise<object>}
 */
const createOrder = async (userId, items) => {
    // Check for duplicate product_ids in a single order
    const productIds = items.map((item) => item.product_id);
    const uniqueProductIds = new Set(productIds);
    if (uniqueProductIds.size !== productIds.length) {
        throw new AppError(
            'Duplicate product_id in items. Each product can only appear once per order.',
            400,
            'DUPLICATE_PRODUCT_IN_ORDER'
        );
    }

    const conn = await pool.getConnection();

    try {
        await conn.beginTransaction();

        // --- Validate each product and build order items ---
        const resolvedItems = [];
        let totalAmount = 0;

        for (const item of items) {
            // Lock the product row to prevent race conditions on stock
            const product = await productRepository.findByIdForUpdate(item.product_id, conn);

            if (!product) {
                throw new AppError(
                    `Product with ID ${item.product_id} not found.`,
                    404,
                    'PRODUCT_NOT_FOUND'
                );
            }

            if (product.stock < item.quantity) {
                throw new AppError(
                    `Insufficient stock for "${product.name}". Available: ${product.stock}, requested: ${item.quantity}.`,
                    400,
                    'INSUFFICIENT_STOCK'
                );
            }

            // Snapshot the price at time of order
            const snapshotPrice = parseFloat(product.price);
            const subtotal = parseFloat((snapshotPrice * item.quantity).toFixed(2));
            totalAmount += subtotal;

            resolvedItems.push({
                productId: product.id,
                quantity: item.quantity,
                price: snapshotPrice,
                subtotal,
            });
        }

        totalAmount = parseFloat(totalAmount.toFixed(2));

        // --- Generate unique order number ---
        const orderNumber = generateOrderNumber();

        // --- Create order ---
        const orderId = await orderRepository.create(
            { userId, orderNumber, totalAmount },
            conn
        );

        // --- Bulk insert order items ---
        const orderItemsPayload = resolvedItems.map((item) => ({
            orderId,
            ...item,
        }));
        await orderRepository.createItems(orderItemsPayload, conn);

        // --- Decrement stock for each product ---
        for (const item of resolvedItems) {
            const success = await productRepository.decrementStock(item.productId, item.quantity, conn);
            if (!success) {
                // Safety net: if concurrent request consumed stock between lock and update
                throw new AppError(
                    `Stock update failed for product ID ${item.productId}. Please try again.`,
                    409,
                    'STOCK_CONFLICT'
                );
            }
        }

        await conn.commit();

        // Return the full order with items
        const order = await orderRepository.findByIdWithItems(orderId);
        return order;

    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
};

/**
 * Update an order's status with transition validation and ownership check.
 * @param {number} id
 * @param {string} newStatus
 * @param {number} userId
 * @returns {Promise<object>}
 */
const updateOrderStatus = async (id, newStatus, userId) => {
    const order = await orderRepository.findById(id);

    if (!order) {
        throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }

    // Ownership check
    if (order.user_id !== userId) {
        throw new AppError('You are not authorized to update this order.', 403, 'FORBIDDEN');
    }

    const allowedNextStatuses = VALID_TRANSITIONS[order.status] || [];
    if (!allowedNextStatuses.includes(newStatus)) {
        throw new AppError(
            `Cannot transition order from "${order.status}" to "${newStatus}". Allowed transitions: ${allowedNextStatuses.join(', ') || 'none'}.`,
            400,
            'INVALID_STATUS_TRANSITION'
        );
    }

    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        await orderRepository.updateStatus(id, newStatus, conn);

        // If cancelling via status update, restore stock
        if (newStatus === 'cancelled') {
            const orderItems = await orderRepository.findItemsByOrderId(id, conn);
            for (const item of orderItems) {
                await productRepository.incrementStock(item.product_id, item.quantity, conn);
            }
        }

        await conn.commit();
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }

    return orderRepository.findByIdWithItems(id);
};

/**
 * Cancel an order (DELETE endpoint).
 * Only allowed if the order is in 'pending' status.
 * Restores product stock atomically.
 * @param {number} id
 * @param {number} userId
 * @returns {Promise<void>}
 */
const cancelOrder = async (id, userId) => {
    const order = await orderRepository.findById(id);

    if (!order) {
        throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }

    // Ownership check
    if (order.user_id !== userId) {
        throw new AppError('You are not authorized to cancel this order.', 403, 'FORBIDDEN');
    }

    // [ASSUMPTION] Only pending orders can be cancelled via the DELETE endpoint
    if (order.status !== 'pending') {
        throw new AppError(
            `Only orders with status "pending" can be cancelled. Current status: "${order.status}".`,
            400,
            'ORDER_NOT_CANCELLABLE'
        );
    }

    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        // Restore stock for each item
        const orderItems = await orderRepository.findItemsByOrderId(id, conn);
        for (const item of orderItems) {
            await productRepository.incrementStock(item.product_id, item.quantity, conn);
        }

        // Mark as cancelled
        await orderRepository.updateStatus(id, 'cancelled', conn);

        await conn.commit();
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
};

module.exports = {
    getMyOrders,
    getOrderById,
    createOrder,
    updateOrderStatus,
    cancelOrder,
};
