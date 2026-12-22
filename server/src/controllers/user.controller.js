import { env } from '../config/env.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/response.js'
import * as userService from '../services/user.service.js'

export const getMe = asyncHandler(async function (req, res) {
  const data = userService.getProfile(req.user)

  return sendSuccess(res, { data: data })
})

export const updateMe = asyncHandler(async function (req, res) {
  const data = await userService.updateProfile(req.user, req.body)

  return sendSuccess(res, { message: 'Profile updated', data: data })
})

export const changePassword = asyncHandler(async function (req, res) {
  let currentRefreshToken = null
  if (req.cookies) {
    currentRefreshToken = req.cookies[env.refreshToken.cookieName]
  }

  await userService.changePassword(req.user, req.body, currentRefreshToken)

  return sendSuccess(res, {
    message: 'Password changed. Other sessions have been signed out.'
  })
})

export const listUsers = asyncHandler(async function (req, res) {
  const data = await userService.listUsers()

  return sendSuccess(res, { data: data })
})
