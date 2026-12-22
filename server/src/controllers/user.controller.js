import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as userService from '../services/user.service.js';

/** GET /api/users/me */
export const getMe = asyncHandler(async (req, res) =>
  sendSuccess(res, { data: userService.getProfile(req.user) }),
);

/** PATCH /api/users/me */
export const updateMe = asyncHandler(async (req, res) => {
  const data = await userService.updateProfile(req.user, req.body);
  return sendSuccess(res, { message: 'Profile updated', data });
});

/** PATCH /api/users/me/password - revokes every other session. */
export const changePassword = asyncHandler(async (req, res) => {
  const currentRefreshToken = req.cookies?.[env.refreshToken.cookieName];
  await userService.changePassword(req.user, req.body, currentRefreshToken);

  return sendSuccess(res, {
    message: 'Password changed. Other sessions have been signed out.',
  });
});

/** GET /api/users - admin only, for the assignee picker. */
export const listUsers = asyncHandler(async (_req, res) => {
  const data = await userService.listUsers();
  return sendSuccess(res, { data });
});
