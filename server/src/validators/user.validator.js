import { z } from 'zod'
import { PASSWORD_POLICY, PASSWORD_POLICY_MESSAGE } from '../utils/password.js'

export const updateProfileSchema = {
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(2, 'Name must be at least 2 characters')
        .max(100, 'Name must be at most 100 characters')
    })
    .strict()
}

export const changePasswordSchema = {
  body: z
    .object({
      currentPassword: z.string().min(1, 'Current password is required').max(128),
      newPassword: z
        .string()
        .min(8, 'Password must be at least 8 characters')
        .max(128, 'Password must be at most 128 characters')
        .regex(PASSWORD_POLICY, PASSWORD_POLICY_MESSAGE),
      confirmPassword: z.string()
    })
    .strict()
    .refine(
      function (data) {
        return data.newPassword === data.confirmPassword
      },
      {
        path: ['confirmPassword'],
        message: 'Passwords do not match'
      }
    )
}
