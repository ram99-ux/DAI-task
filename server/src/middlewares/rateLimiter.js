import { rateLimit } from 'express-rate-limit'
import { env } from '../config/env.js'

export const authRateLimiter = rateLimit({
  windowMs: env.authRateLimit.windowMs,
  limit: env.authRateLimit.max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, please try again later',
    errors: []
  }
})
