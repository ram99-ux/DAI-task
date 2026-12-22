import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { User } from '../models/index.js';

/**
 * Reads the access token from `Authorization: Bearer <token>`, verifies it and
 * attaches the current user to req.user. Returns 401 on anything invalid so the
 * client interceptor knows to attempt a single refresh.
 */
export const authenticate = async (req, _res, next) => {
  try {
    const header = req.headers.authorization ?? '';
    if (!header.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Missing or malformed Authorization header');
    }

    const token = header.slice('Bearer '.length).trim();
    if (!token) throw ApiError.unauthorized('Missing access token');

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw ApiError.unauthorized('Access token expired');
      }
      throw ApiError.unauthorized('Invalid access token');
    }

    const user = await User.findByPk(payload.sub);
    if (!user) throw ApiError.unauthorized('Account no longer exists');
    if (!user.isVerified) throw ApiError.forbidden('Account is not verified');

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};
