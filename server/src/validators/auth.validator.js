import { z } from 'zod'
import { PASSWORD_POLICY, PASSWORD_POLICY_MESSAGE } from '../utils/password.js'

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Email is required')
  .max(255, 'Email must be at most 255 characters')
  .pipe(z.email('Enter a valid email address'))

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(PASSWORD_POLICY, PASSWORD_POLICY_MESSAGE)

const otp = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'Code must be 6 digits')

const captchaToken = z.string().min(1, 'Please complete the captcha')

const name = z
  .string()
  .trim()
  .min(2, 'Name must be at least 2 characters')
  .max(100, 'Name must be at most 100 characters')

export const registerSchema = {
  body: z
    .object({
      name: name,
      email: email,
      password: password,
      confirmPassword: z.string(),
      captchaToken: captchaToken
    })
    .strict()
    .refine(
      function (data) {
        return data.password === data.confirmPassword
      },
      {
        path: ['confirmPassword'],
        message: 'Passwords do not match'
      }
    )
}

export const verifyEmailSchema = {
  body: z
    .object({
      email: email,
      otp: otp
    })
    .strict()
}

export const resendOtpSchema = {
  body: z
    .object({
      email: email,
      purpose: z.enum(['register', 'login']).default('register')
    })
    .strict()
}

export const loginSchema = {
  body: z
    .object({
      email: email,
      password: z.string().min(1, 'Password is required').max(128),
      captchaToken: captchaToken
    })
    .strict()
}

export const verifyLoginSchema = {
  body: z
    .object({
      email: email,
      otp: otp
    })
    .strict()
}
