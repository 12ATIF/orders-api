'use strict';

const { Router } = require('express');
const productController = require('../controllers/product.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
    validateCreateProduct,
    validateUpdateProduct,
    validatePutProduct,
} = require('../validations/product.validation');
const { validateId } = require('../validations/param.validation');

const router = Router();

/**
 * GET /api/v1/products
 * List all products (public). Supports ?page, ?limit, ?search
 */
router.get('/', productController.getAllProducts);

/**
 * GET /api/v1/products/:id
 * Get a single product by ID (public).
 */
router.get('/:id', validateId, validate, productController.getProductById);

/**
 * POST /api/v1/products
 * Create a new product (requires authentication).
 */
router.post(
    '/',
    authenticateToken,
    validateCreateProduct,
    validate,
    productController.createProduct
);

/**
 * PUT /api/v1/products/:id
 * Fully replace a product (requires authentication).
 */
router.put(
    '/:id',
    authenticateToken,
    validateId,
    validatePutProduct,
    validate,
    productController.updateProduct
);

/**
 * PATCH /api/v1/products/:id
 * Partially update a product (requires authentication).
 */
router.patch(
    '/:id',
    authenticateToken,
    validateId,
    validateUpdateProduct,
    validate,
    productController.patchProduct
);

/**
 * DELETE /api/v1/products/:id
 * Delete a product (requires authentication).
 */
router.delete(
    '/:id',
    authenticateToken,
    validateId,
    validate,
    productController.deleteProduct
);

module.exports = router;
