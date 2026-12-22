import { ApiError } from '../utils/ApiError.js'

export function authorize(role) {
  return function (req, res, next) {
    if (!req.user) {
      return next(ApiError.unauthorized())
    }
    if (req.user.role !== role) {
      return next(ApiError.forbidden())
    }
    next()
  }
}
