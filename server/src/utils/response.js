/**
 * Single success envelope used by every endpoint, mirroring the error
 * format produced by the centralised error handler.
 */
export const sendSuccess = (res, { status = 200, message, data, pagination } = {}) => {
  const body = { success: true };
  if (message !== undefined) body.message = message;
  if (data !== undefined) body.data = data;
  if (pagination !== undefined) body.pagination = pagination;
  return res.status(status).json(body);
};

export const buildPagination = ({ page, limit, total }) => ({
  page,
  limit,
  total,
  totalPages: limit > 0 ? Math.ceil(total / limit) : 0,
});
