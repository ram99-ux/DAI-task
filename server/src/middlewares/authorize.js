import { ApiError } from '../utils/ApiError.js';

/**
 * Section 3.1: roles are enforced here, on the backend. Hiding a button in the
 * UI is not an access control; every admin-only route passes through this.
 */
export const authorize =
  (...allowedRoles) =>
  (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!allowedRoles.includes(req.user.role)) {
      return next(ApiError.forbidden());
    }
    return next();
  };
