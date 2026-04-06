import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

import uploadRoutes from './routes/upload.routes.js';
import shareRoutes from './routes/share.routes.js';
import { errorHandler } from './middleware/errorHandler.js';
import config from './config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();

// ── Security ──
app.use(helmet({
    contentSecurityPolicy: false, // Allow frontend to load
    crossOriginEmbedderPolicy: false,
}));

app.use(cors({
    origin: config.nodeEnv === 'production'
        ? true // same-origin in production
        : ['http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type'],
}));

// ── Body Parsing ──
app.use(express.json({ limit: '1mb' }));

// ── Rate Limiting ──
const uploadLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 10,
    message: {
        error: 'Rate limit exceeded',
        message: 'Too many upload requests. Please wait a moment and try again.',
    },
    standardHeaders: true,
    legacyHeaders: false,
});

const shareLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    message: {
        error: 'Rate limit exceeded',
        message: 'Too many requests. Please wait a moment and try again.',
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// ── API Routes ──
app.use('/api/upload', uploadLimiter, uploadRoutes);
app.use('/api/share', shareLimiter, shareRoutes);

// ── Health Check ──
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Serve Frontend in Production ──
if (config.nodeEnv === 'production') {
    const clientBuildPath = join(__dirname, '../../client/dist');
    app.use(express.static(clientBuildPath));

    // SPA fallback — serve index.html for all non-API routes
    app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api')) return next();
        res.sendFile(join(clientBuildPath, 'index.html'));
    });
}

// ── Error Handler ──
app.use(errorHandler);

export default app;
