import { z } from 'zod'

export const PASSWORD_MESSAGE =
  'Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number and a special character'

const PASSWORD_POLICY = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/

const email = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .max(255, 'Email must be at most 255 characters')
  .email('Enter a valid email address')

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(PASSWORD_POLICY, PASSWORD_MESSAGE)

const name = z
  .string()
  .trim()
  .min(2, 'Name must be at least 2 characters')
  .max(100, 'Name must be at most 100 characters')

export const otpSchema = z.object({
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Code must be 6 digits')
})

export const registerSchema = z
  .object({
    name: name,
    email: email,
    password: password,
    confirmPassword: z.string().min(1, 'Confirm your password')
  })
  .refine(
    function (data) {
      return data.password === data.confirmPassword
    },
    { path: ['confirmPassword'], message: 'Passwords do not match' }
  )

export const loginSchema = z.object({
  email: email,
  password: z.string().min(1, 'Password is required').max(128)
})

export const forgotPasswordSchema = z.object({
  email: email
})

export const resetPasswordSchema = z
  .object({
    otp: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Code must be 6 digits'),
    password: password,
    confirmPassword: z.string().min(1, 'Confirm your password')
  })
  .refine(
    function (data) {
      return data.password === data.confirmPassword
    },
    { path: ['confirmPassword'], message: 'Passwords do not match' }
  )

export const profileSchema = z.object({
  name: name
})

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required').max(128),
    newPassword: password,
    confirmPassword: z.string().min(1, 'Confirm your password')
  })
  .refine(
    function (data) {
      return data.newPassword === data.confirmPassword
    },
    { path: ['confirmPassword'], message: 'Passwords do not match' }
  )
