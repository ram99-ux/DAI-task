import { Op } from 'sequelize'
import { ApiError } from '../utils/ApiError.js'
import { hashPassword, verifyPassword } from '../utils/password.js'
import { hashRefreshToken } from '../utils/tokens.js'
import { User, RefreshToken } from '../models/index.js'

export function getProfile(user) {
  return user.toJSON()
}

export async function updateProfile(user, { name }) {
  user.name = name
  await user.save()

  return user.toJSON()
}

export async function changePassword(user, body, currentRefreshToken) {
  const { currentPassword, newPassword } = body

  const matches = await verifyPassword(currentPassword, user.passwordHash)
  if (!matches) {
    throw ApiError.badRequest('Current password is incorrect')
  }

  const sameAsOld = await verifyPassword(newPassword, user.passwordHash)
  if (sameAsOld) {
    throw ApiError.badRequest('New password must be different from the current one')
  }

  user.passwordHash = await hashPassword(newPassword)
  await user.save()

  const where = { userId: user.id, revokedAt: null }

  if (currentRefreshToken) {
    where.tokenHash = { [Op.ne]: hashRefreshToken(currentRefreshToken) }
  }

  await RefreshToken.update({ revokedAt: new Date() }, { where: where })
}

export async function listUsers() {
  const users = await User.findAll({
    where: { isVerified: true },
    order: [['name', 'ASC']]
  })

  return users.map(function (user) {
    return user.toJSON()
  })
}
