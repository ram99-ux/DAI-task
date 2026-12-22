import { Op } from 'sequelize';
import { ApiError } from '../utils/ApiError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { hashRefreshToken } from '../utils/tokens.js';
import { User, RefreshToken } from '../models/index.js';

export const getProfile = (user) => user.toJSON();

/** Section 3.6: update name. */
export const updateProfile = async (user, { name }) => {
  user.name = name;
  await user.save();
  return user.toJSON();
};

/**
 * Section 3.6: changing the password requires the current one, and every other
 * session is revoked afterwards. The session doing the change stays signed in.
 */
export const changePassword = async (user, { currentPassword, newPassword }, currentRefreshToken) => {
  const matches = await verifyPassword(currentPassword, user.passwordHash);
  if (!matches) throw ApiError.badRequest('Current password is incorrect');

  const sameAsOld = await verifyPassword(newPassword, user.passwordHash);
  if (sameAsOld) throw ApiError.badRequest('New password must be different from the current one');

  user.passwordHash = await hashPassword(newPassword);
  await user.save();

  const where = { userId: user.id, revokedAt: null };
  if (currentRefreshToken) {
    where.tokenHash = { [Op.ne]: hashRefreshToken(currentRefreshToken) };
  }
  await RefreshToken.update({ revokedAt: new Date() }, { where });
};

/** Section 3.1: admin only, used by the client to populate the assignee picker. */
export const listUsers = async () => {
  const users = await User.findAll({
    where: { isVerified: true },
    order: [['name', 'ASC']],
  });
  return users.map((user) => user.toJSON());
};
