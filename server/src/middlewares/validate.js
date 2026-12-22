import { ApiError } from '../utils/ApiError.js'

export function validate(schemas) {
  return function (req, res, next) {
    const issues = []
    const sources = ['body', 'query', 'params']

    for (const source of sources) {
      const schema = schemas[source]
      if (!schema) continue

      const result = schema.safeParse(req[source])

      if (!result.success) {
        for (const issue of result.error.issues) {
          issues.push({
            field: issue.path.join('.') || source,
            message: issue.message
          })
        }
        continue
      }

      if (source === 'query') {
        Object.defineProperty(req, 'query', { value: result.data, writable: true })
      } else {
        req[source] = result.data
      }
    }

    if (issues.length > 0) {
      return next(ApiError.unprocessable('Validation failed', issues))
    }

    next()
  }
}
