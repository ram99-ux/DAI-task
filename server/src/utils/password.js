import bcrypt from 'bcrypt';
import { env } from '../config/env.js';

/**
 * Section 2.1: minimum 8 characters, at least one uppercase, one lowercase,
 * one number and one special character. Enforced here on the server; the
 * client runs the same rule for field-level messages.
 */
export const PASSWORD_POLICY =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export const PASSWORD_POLICY_MESSAGE =
  'Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number and a special character';

export const hashPassword = (plain) => bcrypt.hash(plain, env.bcryptRounds);

export const verifyPassword = (plain, hash) => bcrypt.compare(plain, hash);
