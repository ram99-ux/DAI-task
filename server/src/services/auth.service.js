import { Op } from 'sequelize';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { generateOtpCode, hashOtpCode, verifyOtpCode, otpExpiryDate } from '../utils/otp.js';
import {
  signAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  refreshTokenExpiryDate,
} from '../utils/tokens.js';
import { User, Otp, RefreshToken, OTP_PURPOSE, sequelize } from '../models/index.js';
import { sendRegistrationOtp, sendLoginOtp } from './mail.service.js';

/**
 * Section 2.3: the same message is returned whether the email is unknown or the
 * password is wrong, so the endpoint cannot be used to enumerate accounts.
 */
const INVALID_CREDENTIALS = 'Invalid email or password';

/**
 * A valid bcrypt hash that matches nothing. When the email is unknown we still
 * run a comparison against it, so a missing account and a wrong password take
 * about the same time and cannot be told apart by timing.
 */
const DUMMY_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEe.6gGqV6qQ1QmLQ8Z6S2YQ1v5cJ9r5Z0a';

// ---------------------------------------------------------------------------
// OTP helpers (section 2.1 rules, shared by registration and login)
// ---------------------------------------------------------------------------

/**
 * Issues a fresh OTP and invalidates any previous unused one for the same
 * purpose, so only the most recent code can ever be redeemed.
 */
const issueOtp = async (user, purpose) => {
  await Otp.update(
    { consumedAt: new Date() },
    { where: { userId: user.id, purpose, consumedAt: null } },
  );

  const code = generateOtpCode();
  await Otp.create({
    userId: user.id,
    purpose,
    codeHash: await hashOtpCode(code),
    expiresAt: otpExpiryDate(),
    attempts: 0,
  });

  return code;
};

const deliverOtp = async (user, purpose, code) => {
  if (purpose === OTP_PURPOSE.REGISTER) return sendRegistrationOtp(user, code);
  return sendLoginOtp(user, code);
};

/**
 * Section 2.1: expires in 5 minutes, at most 3 wrong attempts before a new code
 * is required, and single use once accepted.
 */
const consumeOtp = async (user, purpose, code) => {
  const otp = await Otp.findOne({
    where: { userId: user.id, purpose, consumedAt: null },
    order: [['createdAt', 'DESC']],
  });

  if (!otp) {
    throw ApiError.badRequest('No active code. Please request a new one.');
  }
  if (otp.isExpired) {
    throw ApiError.badRequest('Code has expired. Please request a new one.');
  }
  if (otp.attempts >= env.otp.maxAttempts) {
    throw ApiError.badRequest('Too many incorrect attempts. Please request a new one.');
  }

  const matches = await verifyOtpCode(code, otp.codeHash);
  if (!matches) {
    otp.attempts += 1;
    // Burn the code outright once the attempt limit is reached.
    if (otp.attempts >= env.otp.maxAttempts) otp.consumedAt = new Date();
    await otp.save();

    const remaining = Math.max(env.otp.maxAttempts - otp.attempts, 0);
    throw ApiError.badRequest(
      remaining > 0
        ? `Invalid code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
        : 'Invalid code. Please request a new one.',
    );
  }

  otp.consumedAt = new Date();
  await otp.save();
};

/** Section 2.1 [Should]: resend is refused inside the 60 second cooldown. */
const assertResendAllowed = async (user, purpose) => {
  const latest = await Otp.findOne({
    where: { userId: user.id, purpose },
    order: [['createdAt', 'DESC']],
  });
  if (!latest) return;

  const elapsedSeconds = (Date.now() - latest.createdAt.getTime()) / 1000;
  const remaining = Math.ceil(env.otp.resendCooldownSeconds - elapsedSeconds);
  if (remaining > 0) {
    throw ApiError.tooManyRequests(`Please wait ${remaining}s before requesting a new code`);
  }
};

// ---------------------------------------------------------------------------
// Session helpers (section 2.4)
// ---------------------------------------------------------------------------

/** Issues an access token plus a brand new refresh token row. */
const startSession = async (user) => {
  const refreshToken = generateRefreshToken();
  await RefreshToken.create({
    userId: user.id,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: refreshTokenExpiryDate(),
  });

  return { accessToken: signAccessToken(user), refreshToken };
};

export const revokeAllSessions = (userId, options = {}) =>
  RefreshToken.update(
    { revokedAt: new Date() },
    { where: { userId, revokedAt: null }, ...options },
  );

// ---------------------------------------------------------------------------
// Registration (section 2.1)
// ---------------------------------------------------------------------------

export const register = async ({ name, email, password }) => {
  const existing = await User.findOne({ where: { email } });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    passwordHash: await hashPassword(password),
    role: 'member',
    // The account stays inactive until the emailed OTP is verified.
    isVerified: false,
  });

  const code = await issueOtp(user, OTP_PURPOSE.REGISTER);
  await deliverOtp(user, OTP_PURPOSE.REGISTER, code);

  return { email: user.email };
};

export const verifyEmail = async ({ email, otp }) => {
  const user = await User.findOne({ where: { email } });
  if (!user) throw ApiError.badRequest('Invalid verification request');
  if (user.isVerified) throw ApiError.badRequest('Account is already verified');

  await consumeOtp(user, OTP_PURPOSE.REGISTER, otp);

  user.isVerified = true;
  await user.save();
};

export const resendOtp = async ({ email, purpose }) => {
  const user = await User.findOne({ where: { email } });

  // Do not confirm whether the address is registered.
  if (!user) return;
  if (purpose === OTP_PURPOSE.REGISTER && user.isVerified) return;
  if (purpose === OTP_PURPOSE.LOGIN && !user.isVerified) return;

  await assertResendAllowed(user, purpose);
  const code = await issueOtp(user, purpose);
  await deliverOtp(user, purpose, code);
};

// ---------------------------------------------------------------------------
// Login, step 1 of 2 (section 2.3)
// ---------------------------------------------------------------------------

export const login = async ({ email, password }) => {
  const user = await User.findOne({ where: { email } });

  if (!user) {
    // Burn comparable time so a missing account is not detectable.
    await verifyPassword(password, DUMMY_HASH);
    throw ApiError.unauthorized(INVALID_CREDENTIALS);
  }

  // Section 2.3 [Should]: locked for 15 minutes after 5 failed attempts.
  if (user.isLocked) {
    const minutes = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000);
    throw ApiError.tooManyRequests(
      `Account is temporarily locked. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
    );
  }

  const passwordMatches = await verifyPassword(password, user.passwordHash);

  if (!passwordMatches) {
    user.failedLoginAttempts += 1;
    if (user.failedLoginAttempts >= env.lockout.maxFailedAttempts) {
      user.lockedUntil = new Date(Date.now() + env.lockout.lockMinutes * 60_000);
      user.failedLoginAttempts = 0;
    }
    await user.save();
    throw ApiError.unauthorized(INVALID_CREDENTIALS);
  }

  // Successful password check clears the counter and any expired lock.
  user.failedLoginAttempts = 0;
  user.lockedUntil = null;
  await user.save();

  if (!user.isVerified) {
    const code = await issueOtp(user, OTP_PURPOSE.REGISTER);
    await deliverOtp(user, OTP_PURPOSE.REGISTER, code);
    throw ApiError.forbidden('Account is not verified. A new verification code has been sent.');
  }

  // No tokens at this step: only a login OTP is sent.
  const code = await issueOtp(user, OTP_PURPOSE.LOGIN);
  await deliverOtp(user, OTP_PURPOSE.LOGIN, code);

  return { email: user.email };
};

// ---------------------------------------------------------------------------
// Login, step 2 of 2 (section 2.3) - tokens are issued only here
// ---------------------------------------------------------------------------

export const verifyLogin = async ({ email, otp }) => {
  const user = await User.findOne({ where: { email } });
  if (!user || !user.isVerified) throw ApiError.unauthorized(INVALID_CREDENTIALS);
  if (user.isLocked) throw ApiError.tooManyRequests('Account is temporarily locked');

  await consumeOtp(user, OTP_PURPOSE.LOGIN, otp);

  const { accessToken, refreshToken } = await startSession(user);
  return { user, accessToken, refreshToken };
};

// ---------------------------------------------------------------------------
// Refresh with rotation (section 2.4)
// ---------------------------------------------------------------------------

export const refresh = async (presentedToken) => {
  if (!presentedToken) throw ApiError.unauthorized('Refresh token missing');

  const tokenHash = hashRefreshToken(presentedToken);
  const stored = await RefreshToken.findOne({ where: { tokenHash } });

  if (!stored) throw ApiError.unauthorized('Invalid refresh token');

  // Bonus (section 2.4): a token that was already rotated away is being replayed.
  // Treat it as a stolen token and drop every session for that user.
  if (stored.revokedAt !== null) {
    await revokeAllSessions(stored.userId);
    throw ApiError.unauthorized('Refresh token reuse detected. All sessions revoked.');
  }

  if (stored.expiresAt <= new Date()) {
    throw ApiError.unauthorized('Refresh token expired');
  }

  const user = await User.findByPk(stored.userId);
  if (!user || !user.isVerified) throw ApiError.unauthorized('Invalid refresh token');

  // Rotation: the presented token is invalidated and a new one takes its place.
  return sequelize.transaction(async (transaction) => {
    stored.revokedAt = new Date();
    await stored.save({ transaction });

    const newRefreshToken = generateRefreshToken();
    await RefreshToken.create(
      {
        userId: user.id,
        tokenHash: hashRefreshToken(newRefreshToken),
        expiresAt: refreshTokenExpiryDate(),
      },
      { transaction },
    );

    return { user, accessToken: signAccessToken(user), refreshToken: newRefreshToken };
  });
};

// ---------------------------------------------------------------------------
// Logout (section 2.4)
// ---------------------------------------------------------------------------

export const logout = async (presentedToken) => {
  if (!presentedToken) return;
  // The row is deleted outright, so the token cannot be used again.
  await RefreshToken.destroy({ where: { tokenHash: hashRefreshToken(presentedToken) } });
};

/** Housekeeping: drop refresh rows that are long dead. */
export const purgeExpiredTokens = () =>
  RefreshToken.destroy({ where: { expiresAt: { [Op.lt]: new Date() } } });
