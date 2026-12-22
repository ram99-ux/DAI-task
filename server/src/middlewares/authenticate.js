import { ApiError } from '../utils/ApiError.js'
import { verifyAccessToken } from '../utils/tokens.js'
import { User } from '../models/index.js'

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || ''

    if (!header.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Missing or malformed Authorization header')
    }

    const token = header.replace('Bearer ', '').trim()
    if (!token) {
      throw ApiError.unauthorized('Missing access token')
    }

    let payload
    try {
      payload = verifyAccessToken(token)
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw ApiError.unauthorized('Access token expired')
      }
      throw ApiError.unauthorized('Invalid access token')
    }

    const user = await User.findByPk(payload.sub)
    if (!user) {
      throw ApiError.unauthorized('Account no longer exists')
    }
    if (!user.isVerified) {
      throw ApiError.forbidden('Account is not verified')
    }

    req.user = user
    next()
  } catch (error) {
    next(error)
  }
}
