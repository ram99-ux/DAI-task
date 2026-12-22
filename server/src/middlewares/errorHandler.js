import { ValidationError, UniqueConstraintError, ForeignKeyConstraintError } from 'sequelize';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';

/** 404 for any route that did not match. */
export const notFoundHandler = (req, _res, next) => {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
};

/**
 * Section 4.2: one centralised error handler producing a single error format:
 * { success: false, message: "...", errors: [...] }
 */
// eslint-disable-next-line no-unused-vars -- Express identifies this by arity
export const errorHandler = (error, _req, res, _next) => {
  let statusCode = 500;
  let message = 'Something went wrong';
  let errors = [];

  if (error instanceof ApiError) {
    statusCode = error.statusCode;
    message = error.message;
    errors = error.errors;
  } else if (error instanceof UniqueConstraintError) {
    statusCode = 409;
    message = 'Resource already exists';
    errors = error.errors.map((e) => ({ field: e.path, message: e.message }));
  } else if (error instanceof ForeignKeyConstraintError) {
    statusCode = 400;
    message = 'Referenced resource does not exist';
  } else if (error instanceof ValidationError) {
    statusCode = 422;
    message = 'Validation failed';
    errors = error.errors.map((e) => ({ field: e.path, message: e.message }));
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON body';
  }

  if (statusCode >= 500) {
    console.error('[error]', error);
  }

  const body = { success: false, message, errors };
  if (!env.isProduction && statusCode >= 500) {
    body.stack = error.stack;
  }

  return res.status(statusCode).json(body);
};
