import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

/**
 * Section 2.3: rate-limit all /api/auth/* routes, per IP.
 * Responds with 429 in the project's standard error shape.
 */
export const authRateLimiter = rateLimit({
  windowMs: env.authRateLimit.windowMs,
  limit: env.authRateLimit.max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, please try again later',
    errors: [],
  },
});
