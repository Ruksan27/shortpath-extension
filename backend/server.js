// Backend proxy is optional - Extension works standalone with public OSM services
// This proxy is only needed if you want to:
// - Use OpenRouteService with API key (higher rate limits)
// - Cache responses for better performance
// - Add custom rate limiting

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import routesApi from './api/routes.js';
import { apiRateLimiter } from './utils/rateLimit.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Security & CORS Middleware
app.use(helmet());

// CORS configuration
const allowedOrigins = process.env.ALLOWED_ORIGIN 
    ? process.env.ALLOWED_ORIGIN.split(',').map(origin => origin.trim())
    : [];

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes('*') || allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    methods: ['POST', 'GET', 'OPTIONS']
}));

app.use(express.json({ limit: '1mb' }));

// Rate Limiter
app.use('/api', apiRateLimiter);

// Health Check
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', time: new Date().toISOString() });
});

// Mount Routes
app.use('/api/routes', routesApi);

// Error Handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal Server Error' });
});

app.listen(PORT, () => {
    console.log(`[ShortPath Proxy] Listening on port ${PORT}`);
    console.log('✅ Optional proxy server ready (extension works without this)');
});
