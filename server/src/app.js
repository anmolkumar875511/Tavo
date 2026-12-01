import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { API_PREFIX } from './config/constants.js';
import routes from './routes/index.js';
import { errorHandler, notFound } from './middlewares/errorHandler.js';

const app = express();

// Render and similar hosts sit behind one proxy. Without this, every visitor shares one IP for rate limits
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: env.clientUrls }));
app.use(express.json({ limit: '1mb' }));

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health',
  message: { message: 'Too many requests. Slow down for a moment' },
});

app.use(API_PREFIX, apiLimiter, routes);
app.use(notFound);
app.use(errorHandler);

export default app;
