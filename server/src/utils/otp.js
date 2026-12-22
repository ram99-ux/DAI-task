import crypto from 'node:crypto'
import bcrypt from 'bcrypt'
import { env } from '../config/env.js'

export function generateOtpCode() {
  const number = crypto.randomInt(0, 1000000)
  return String(number).padStart(6, '0')
}

export function generateChallengeId() {
  return crypto.randomBytes(32).toString('hex')
}

export function hashOtpCode(code) {
  return bcrypt.hash(code, env.bcryptRounds)
}

export function verifyOtpCode(code, hash) {
  return bcrypt.compare(code, hash)
}

export function otpExpiryDate() {
  const minutes = env.otp.expiresMinutes
  return new Date(Date.now() + minutes * 60 * 1000)
}
