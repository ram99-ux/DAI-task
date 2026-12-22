import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { env } from '../config/env.js';

/** Cryptographically random 6-digit code, zero padded. */
export const generateOtpCode = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');

/** Section 2.1: OTPs are stored hashed, never in plain text. */
export const hashOtpCode = (code) => bcrypt.hash(code, env.bcryptRounds);

export const verifyOtpCode = (code, hash) => bcrypt.compare(code, hash);

export const otpExpiryDate = () => new Date(Date.now() + env.otp.expiresMinutes * 60 * 1000);
