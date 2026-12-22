import { Router } from 'express'
import { validate } from '../middlewares/validate.js'
import { authenticate } from '../middlewares/authenticate.js'
import { authRateLimiter, sessionRateLimiter } from '../middlewares/rateLimiter.js'
import * as authController from '../controllers/auth.controller.js'
import {
  registerSchema,
  verifyEmailSchema,
  resendOtpSchema,
  loginSchema,
  verifyLoginSchema,
  forgotPasswordSchema,
  resetPasswordSchema
} from '../validators/auth.validator.js'

export const authRouter = Router()

authRouter.get('/captcha', sessionRateLimiter, authController.captcha)

authRouter.post('/register', authRateLimiter, validate(registerSchema), authController.register)
authRouter.post(
  '/verify-email',
  authRateLimiter,
  validate(verifyEmailSchema),
  authController.verifyEmail
)
authRouter.post('/resend-otp', authRateLimiter, validate(resendOtpSchema), authController.resendOtp)
authRouter.post('/login', authRateLimiter, validate(loginSchema), authController.login)
authRouter.post(
  '/verify-login',
  authRateLimiter,
  validate(verifyLoginSchema),
  authController.verifyLogin
)

authRouter.post(
  '/forgot-password',
  authRateLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword
)
authRouter.post(
  '/reset-password',
  authRateLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword
)

authRouter.post('/refresh', sessionRateLimiter, authController.refresh)
authRouter.post('/logout', sessionRateLimiter, authController.logout)
authRouter.post('/logout-all', sessionRateLimiter, authenticate, authController.logoutAll)
