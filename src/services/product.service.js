'use strict';

const productRepository = require('../repositories/product.repository');
const AppError = require('../utils/AppError');

/**
 * Product Service
 * Business logic for product operations.
 */

/**
 * Get all products with pagination and optional search.
 * @param {{ page?: number, limit?: number, search?: string }} query
 * @returns {Promise<object>}
 */
const getAllProducts = async ({ page = 1, limit = 10, search = '' } = {}) => {
    const { data, total } = await productRepository.findAll({ page, limit, search });

    return {
        products: data,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};

/**
 * Get a single product by ID.
 * @param {number} id
 * @returns {Promise<object>}
 */
const getProductById = async (id) => {
    const product = await productRepository.findById(id);
    if (!product) {
        throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
    }
    return product;
};

/**
 * Create a new product.
 * @param {{ name: string, description?: string, price: number, stock: number }} data
 * @returns {Promise<object>}
 */
const createProduct = async (data) => {
    return productRepository.create(data);
};

/**
 * Fully replace a product (PUT).
 * @param {number} id
 * @param {{ name: string, description?: string, price: number, stock: number }} data
 * @returns {Promise<object>}
 */
const updateProduct = async (id, data) => {
    const existing = await productRepository.findById(id);
    if (!existing) {
        throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
    }
    return productRepository.update(id, data);
};

/**
 * Partially update a product (PATCH).
 * @param {number} id
 * @param {object} fields
 * @returns {Promise<object>}
 */
const patchProduct = async (id, fields) => {
    const existing = await productRepository.findById(id);
    if (!existing) {
        throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
    }

    if (Object.keys(fields).length === 0) {
        throw new AppError('No valid fields provided for update.', 400, 'NO_FIELDS_TO_UPDATE');
    }

    return productRepository.patch(id, fields);
};

/**
 * Delete a product by ID.
 * The DB foreign key (RESTRICT) will prevent deletion if product is in order_items.
 * @param {number} id
 * @returns {Promise<void>}
 */
const deleteProduct = async (id) => {
    const existing = await productRepository.findById(id);
    if (!existing) {
        throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
    }
    await productRepository.remove(id);
};

module.exports = {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    patchProduct,
    deleteProduct,
};
