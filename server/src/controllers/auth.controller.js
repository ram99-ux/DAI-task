import { env } from '../config/env.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/response.js'
import { refreshCookieOptions } from '../utils/tokens.js'
import * as authService from '../services/auth.service.js'
import { getCaptchaConfig, verifyCaptcha } from '../services/captcha.service.js'

const COOKIE_NAME = env.refreshToken.cookieName

function setRefreshCookie(res, token) {
  res.cookie(COOKIE_NAME, token, refreshCookieOptions())
}

function clearRefreshCookie(res) {
  const options = refreshCookieOptions()
  delete options.maxAge

  res.clearCookie(COOKIE_NAME, options)
}

function readRefreshCookie(req) {
  if (!req.cookies) return null
  return req.cookies[COOKIE_NAME]
}

export const captcha = asyncHandler(async function (req, res) {
  return sendSuccess(res, { data: getCaptchaConfig() })
})

export const register = asyncHandler(async function (req, res) {
  await verifyCaptcha(req.body.captchaToken, req.ip)

  const data = await authService.register(req.body)

  return sendSuccess(res, {
    status: 201,
    message: 'Registered. Check your email for the 6-digit verification code.',
    data: data
  })
})

export const verifyEmail = asyncHandler(async function (req, res) {
  await authService.verifyEmail(req.body)

  return sendSuccess(res, { message: 'Email verified. You can now log in.' })
})

export const resendOtp = asyncHandler(async function (req, res) {
  await authService.resendOtp(req.body)

  return sendSuccess(res, {
    message: 'If the account exists, a new code has been sent.'
  })
})

export const login = asyncHandler(async function (req, res) {
  await verifyCaptcha(req.body.captchaToken, req.ip)

  const data = await authService.login(req.body)

  return sendSuccess(res, {
    message: 'Credentials accepted. Check your email for the 6-digit login code.',
    data: data
  })
})

export const verifyLogin = asyncHandler(async function (req, res) {
  const { user, accessToken, refreshToken } = await authService.verifyLogin(req.body)

  setRefreshCookie(res, refreshToken)

  return sendSuccess(res, {
    message: 'Logged in',
    data: { user: user.toJSON(), accessToken: accessToken }
  })
})

export const refresh = asyncHandler(async function (req, res) {
  const presented = readRefreshCookie(req)

  try {
    const { user, accessToken, refreshToken } = await authService.refresh(presented)
    setRefreshCookie(res, refreshToken)

    return sendSuccess(res, {
      data: { user: user.toJSON(), accessToken: accessToken }
    })
  } catch (error) {
    clearRefreshCookie(res)
    throw error
  }
})

export const forgotPassword = asyncHandler(async function (req, res) {
  await verifyCaptcha(req.body.captchaToken, req.ip)

  const data = await authService.forgotPassword(req.body)

  return sendSuccess(res, {
    message: 'If the account exists, a 6-digit reset code has been sent.',
    data: data
  })
})

export const resetPassword = asyncHandler(async function (req, res) {
  await authService.resetPassword(req.body)
  clearRefreshCookie(res)

  return sendSuccess(res, {
    message: 'Password reset. All sessions have been signed out, please log in again.'
  })
})

export const logoutAll = asyncHandler(async function (req, res) {
  const revoked = await authService.logoutAll(req.user.id)
  clearRefreshCookie(res)

  return sendSuccess(res, {
    message: 'Signed out of every device',
    data: { sessionsRevoked: revoked }
  })
})

export const logout = asyncHandler(async function (req, res) {
  await authService.logout(readRefreshCookie(req))
  clearRefreshCookie(res)

  return sendSuccess(res, { message: 'Logged out' })
})
