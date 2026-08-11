import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import routes from './routes/index.js';
import { errorHandler } from './middleware/error.js';
export const app = express();

// Trust the first proxy in front of the app (Render, Railway, Heroku, nginx, etc.).
// Required so express-rate-limit can read the real client IP from X-Forwarded-For
// instead of seeing only the proxy's IP and throwing ERR_ERL_UNEXPECTED_X_FORWARDED_FOR.
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL?.split(',') || true }));
app.use(express.json());
app.use(
  '/api/auth/login',
  rateLimit({ windowMs: 15 * 60_000, max: 10, standardHeaders: true, legacyHeaders: false })
);
app.use('/api', routes);
app.use(errorHandler);
