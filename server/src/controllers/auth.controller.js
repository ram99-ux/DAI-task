import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { refreshCookieOptions } from '../utils/tokens.js';
import * as authService from '../services/auth.service.js';
import { getCaptchaConfig, verifyCaptcha } from '../services/captcha.service.js';

const COOKIE = env.refreshToken.cookieName;

/** Section 2.4: the refresh token only ever travels in an httpOnly cookie. */
const setRefreshCookie = (res, token) => {
  res.cookie(COOKIE, token, refreshCookieOptions());
};

const clearRefreshCookie = (res) => {
  res.clearCookie(COOKIE, { ...refreshCookieOptions(), maxAge: undefined });
};

/**
 * GET /api/auth/captcha
 * With reCAPTCHA v2 the challenge is rendered by Google, so this returns the
 * public site key the client needs. The secret key stays on the server.
 */
export const captcha = asyncHandler(async (_req, res) => {
  return sendSuccess(res, { data: getCaptchaConfig() });
});

/** POST /api/auth/register */
export const register = asyncHandler(async (req, res) => {
  await verifyCaptcha(req.body.captchaToken, req.ip);
  const data = await authService.register(req.body);

  return sendSuccess(res, {
    status: 201,
    message: 'Registered. Check your email for the 6-digit verification code.',
    data,
  });
});

/** POST /api/auth/verify-email */
export const verifyEmail = asyncHandler(async (req, res) => {
  await authService.verifyEmail(req.body);
  return sendSuccess(res, { message: 'Email verified. You can now log in.' });
});

/** POST /api/auth/resend-otp */
export const resendOtp = asyncHandler(async (req, res) => {
  await authService.resendOtp(req.body);
  // Always the same answer, so the endpoint cannot confirm an address exists.
  return sendSuccess(res, {
    message: 'If the account exists, a new code has been sent.',
  });
});

/** POST /api/auth/login - step 1: no tokens, only an OTP is sent. */
export const login = asyncHandler(async (req, res) => {
  await verifyCaptcha(req.body.captchaToken, req.ip);
  const data = await authService.login(req.body);

  return sendSuccess(res, {
    message: 'Credentials accepted. Check your email for the 6-digit login code.',
    data,
  });
});

/** POST /api/auth/verify-login - step 2: tokens are issued here only. */
export const verifyLogin = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.verifyLogin(req.body);
  setRefreshCookie(res, refreshToken);

  return sendSuccess(res, {
    message: 'Logged in',
    data: { user: user.toJSON(), accessToken },
  });
});

/** POST /api/auth/refresh - rotates the refresh token and returns a new access token. */
export const refresh = asyncHandler(async (req, res) => {
  const presented = req.cookies?.[COOKIE];

  try {
    const { user, accessToken, refreshToken } = await authService.refresh(presented);
    setRefreshCookie(res, refreshToken);
    return sendSuccess(res, { data: { user: user.toJSON(), accessToken } });
  } catch (error) {
    // A refresh that fails leaves no stale cookie behind.
    clearRefreshCookie(res);
    throw error;
  }
});

/** POST /api/auth/logout - clears the cookie and deletes the row. */
export const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.cookies?.[COOKIE]);
  clearRefreshCookie(res);
  return sendSuccess(res, { message: 'Logged out' });
});
