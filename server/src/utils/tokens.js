import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/** Access token: short lived, sent in the Authorization header, held in memory on the client. */
export const signAccessToken = (user) =>
  jwt.sign({ sub: String(user.id), role: user.role }, env.accessToken.secret, {
    expiresIn: env.accessToken.expiresIn,
  });

export const verifyAccessToken = (token) => jwt.verify(token, env.accessToken.secret);

/**
 * Refresh token: an opaque 64-byte random string. Only its SHA-256 hash is
 * stored, so a database leak does not hand over usable sessions.
 */
export const generateRefreshToken = () => crypto.randomBytes(64).toString('hex');

export const hashRefreshToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

export const refreshTokenExpiryDate = () =>
  new Date(Date.now() + env.refreshToken.expiresDays * 24 * 60 * 60 * 1000);

export const refreshCookieOptions = () => ({
  httpOnly: true,
  secure: env.refreshToken.cookieSecure,
  sameSite: env.refreshToken.cookieSameSite,
  maxAge: env.refreshToken.expiresDays * 24 * 60 * 60 * 1000,
  path: '/',
});
