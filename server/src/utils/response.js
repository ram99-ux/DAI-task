export function sendSuccess(res, options = {}) {
  const { status = 200, message, data, pagination } = options

  const body = { success: true }
  if (message !== undefined) body.message = message
  if (data !== undefined) body.data = data
  if (pagination !== undefined) body.pagination = pagination

  return res.status(status).json(body)
}

export function buildPagination({ page, limit, total }) {
  let totalPages = 0
  if (limit > 0) totalPages = Math.ceil(total / limit)

  return { page, limit, total, totalPages }
}
