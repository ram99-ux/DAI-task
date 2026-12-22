export function getErrorMessage(error, fallback = 'Something went wrong') {
  if (error && error.response && error.response.data && error.response.data.message) {
    return error.response.data.message
  }
  if (error && error.message === 'Network Error') {
    return 'Cannot reach the server. Is it running?'
  }
  return fallback
}

export function getFieldErrors(error) {
  const result = {}

  if (!error || !error.response || !error.response.data) {
    return result
  }

  const errors = error.response.data.errors
  if (!Array.isArray(errors)) {
    return result
  }

  errors.forEach(function (item) {
    if (item.field && !result[item.field]) {
      result[item.field] = item.message
    }
  })

  return result
}

export function getStatus(error) {
  if (error && error.response) {
    return error.response.status
  }
  return 0
}
