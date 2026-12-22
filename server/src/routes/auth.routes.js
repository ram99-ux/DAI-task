import { Router } from 'express'
import { validate } from '../middlewares/validate.js'
import { authRateLimiter } from '../middlewares/rateLimiter.js'
import * as authController from '../controllers/auth.controller.js'
import {
  registerSchema,
  verifyEmailSchema,
  resendOtpSchema,
  loginSchema,
  verifyLoginSchema
} from '../validators/auth.validator.js'

export const authRouter = Router()

authRouter.use(authRateLimiter)

authRouter.get('/captcha', authController.captcha)
authRouter.post('/register', validate(registerSchema), authController.register)
authRouter.post('/verify-email', validate(verifyEmailSchema), authController.verifyEmail)
authRouter.post('/resend-otp', validate(resendOtpSchema), authController.resendOtp)
authRouter.post('/login', validate(loginSchema), authController.login)
authRouter.post('/verify-login', validate(verifyLoginSchema), authController.verifyLogin)
authRouter.post('/refresh', authController.refresh)
authRouter.post('/logout', authController.logout)
