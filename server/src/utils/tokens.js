import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'

export function signAccessToken(user) {
  const payload = { sub: String(user.id), role: user.role }
  return jwt.sign(payload, env.accessToken.secret, {
    expiresIn: env.accessToken.expiresIn
  })
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.accessToken.secret)
}

export function generateRefreshToken() {
  return crypto.randomBytes(64).toString('hex')
}

export function hashRefreshToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export function refreshTokenExpiryDate() {
  const days = env.refreshToken.expiresDays
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000)
}

export function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.refreshToken.cookieSecure,
    sameSite: env.refreshToken.cookieSameSite,
    maxAge: env.refreshToken.expiresDays * 24 * 60 * 60 * 1000,
    path: '/'
  }
}
