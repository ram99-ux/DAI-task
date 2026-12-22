import bcrypt from 'bcrypt'
import { env } from '../config/env.js'

export const PASSWORD_POLICY = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/

export const PASSWORD_POLICY_MESSAGE =
  'Password must be at least 8 characters and include an uppercase letter, a lowercase letter and a number'

export function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, env.bcryptRounds)
}

export function verifyPassword(plainPassword, hash) {
  return bcrypt.compare(plainPassword, hash)
}
