import { rateLimit } from 'express-rate-limit'
import { env } from '../config/env.js'

const tooManyRequests = {
  success: false,
  message: 'Too many requests, please try again later',
  errors: []
}

export const authRateLimiter = rateLimit({
  windowMs: env.authRateLimit.windowMs,
  limit: env.authRateLimit.max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooManyRequests
})

export const sessionRateLimiter = rateLimit({
  windowMs: env.authRateLimit.windowMs,
  limit: env.authRateLimit.sessionMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooManyRequests
})
