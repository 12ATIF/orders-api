'use strict';

const productService = require('../services/product.service');
const { sendSuccess } = require('../utils/response');

/**
 * Product Controller
 * Handles HTTP req/res for product endpoints.
 */

/**
 * GET /api/v1/products
 */
const getAllProducts = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = Math.min(parseInt(req.query.limit, 10) || 10, 100);
        const search = req.query.search || '';

        const result = await productService.getAllProducts({ page, limit, search });

        return sendSuccess(res, {
            message: 'Products retrieved successfully.',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/v1/products/:id
 */
const getProductById = async (req, res, next) => {
    try {
        const product = await productService.getProductById(req.params.id);

        return sendSuccess(res, {
            message: 'Product retrieved successfully.',
            data: { product },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/v1/products
 */
const createProduct = async (req, res, next) => {
    try {
        const { name, description, price, stock } = req.body;
        const product = await productService.createProduct({ name, description, price, stock });

        return sendSuccess(res, {
            message: 'Product created successfully.',
            data: { product },
            statusCode: 201,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PUT /api/v1/products/:id
 */
const updateProduct = async (req, res, next) => {
    try {
        const { name, description, price, stock } = req.body;
        const product = await productService.updateProduct(req.params.id, {
            name,
            description,
            price,
            stock,
        });

        return sendSuccess(res, {
            message: 'Product updated successfully.',
            data: { product },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PATCH /api/v1/products/:id
 */
const patchProduct = async (req, res, next) => {
    try {
        const allowedFields = ['name', 'description', 'price', 'stock'];
        const fields = {};
        for (const key of allowedFields) {
            if (key in req.body) {
                fields[key] = req.body[key];
            }
        }

        const product = await productService.patchProduct(req.params.id, fields);

        return sendSuccess(res, {
            message: 'Product patched successfully.',
            data: { product },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * DELETE /api/v1/products/:id
 */
const deleteProduct = async (req, res, next) => {
    try {
        await productService.deleteProduct(req.params.id);

        return sendSuccess(res, {
            message: 'Product deleted successfully.',
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    patchProduct,
    deleteProduct,
};
