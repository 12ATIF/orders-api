'use strict';

/**
 * Generate a unique order number.
 * Format: ORD-YYYYMMDD-XXXXX (e.g. ORD-20260818-A1B2C)
 * @returns {string}
 */
const generateOrderNumber = () => {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const day = String(now.getUTCDate()).padStart(2, '0');
    const datePart = `${year}${month}${day}`;

    // 5-character random alphanumeric suffix
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let suffix = '';
    for (let i = 0; i < 5; i++) {
        suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return `ORD-${datePart}-${suffix}`;
};

module.exports = { generateOrderNumber };
