import { ApiError } from '../utils/ApiError.js';

/**
 * Validates req.body / req.query / req.params against Zod schemas.
 *
 * The parsed result replaces the raw input, so downstream code only ever sees
 * values of the declared type. That is what stops a JSON body such as
 * { "email": { "$gt": "" } } from reaching a query: it fails the string check
 * here and never becomes a lookup value.
 */
export const validate = (schemas) => (req, _res, next) => {
  const issues = [];

  for (const source of ['body', 'query', 'params']) {
    const schema = schemas[source];
    if (!schema) continue;

    const result = schema.safeParse(req[source]);
    if (result.success) {
      // req.query is a getter-only property in Express 5, so assign in place.
      if (source === 'query') {
        Object.defineProperty(req, 'query', { value: result.data, writable: true });
      } else {
        req[source] = result.data;
      }
    } else {
      for (const issue of result.error.issues) {
        issues.push({
          field: issue.path.join('.') || source,
          message: issue.message,
        });
      }
    }
  }

  if (issues.length > 0) {
    return next(ApiError.unprocessable('Validation failed', issues));
  }
  return next();
};
