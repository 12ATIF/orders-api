'use strict';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const routes = require('./routes');
const errorMiddleware = require('./middlewares/error.middleware');
const notFoundMiddleware = require('./middlewares/notFound.middleware');

const app = express();

// ============================================================
// Security Middleware
// ============================================================
app.use(helmet());

app.use(cors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Rate limiting — global
const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many requests, please try again later.',
        error: { code: 'RATE_LIMIT_EXCEEDED' },
    },
});

// Rate limiting — auth routes (stricter)
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many authentication attempts, please try again later.',
        error: { code: 'AUTH_RATE_LIMIT_EXCEEDED' },
    },
});

app.use(globalLimiter);

// ============================================================
// Body Parser
// ============================================================
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ============================================================
// Health Check
// ============================================================
app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Service is running',
        data: {
            service: 'order-management-api',
            version: '1.0.0',
            timestamp: new Date().toISOString(),
        },
    });
});

// ============================================================
// API Routes
// ============================================================
app.use('/api/v1/auth', authLimiter);
app.use('/api/v1', routes);

// ============================================================
// Error Handling
// ============================================================
app.use(notFoundMiddleware);
app.use(errorMiddleware);

module.exports = app;
