import axios from 'axios'

const baseURL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api'

const SKIP_REFRESH_PATHS = [
  '/auth/login',
  '/auth/verify-login',
  '/auth/register',
  '/auth/verify-email',
  '/auth/resend-otp',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/refresh',
  '/auth/logout',
  '/auth/captcha'
]

export const api = axios.create({
  baseURL: baseURL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' }
})

let accessToken = null
let refreshPromise = null
let onSessionLost = null

export function setAccessToken(token) {
  accessToken = token
}

export function getAccessToken() {
  return accessToken
}

export function setSessionLostHandler(handler) {
  onSessionLost = handler
}

function shouldSkipRefresh(url) {
  if (!url) return false

  const path = url.split('?')[0].replace(/\/+$/, '')

  return SKIP_REFRESH_PATHS.indexOf(path) !== -1
}

export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(baseURL + '/auth/refresh', {}, { withCredentials: true })
      .then(function (response) {
        const data = response.data.data
        accessToken = data.accessToken
        return data
      })
      .finally(function () {
        refreshPromise = null
      })
  }

  return refreshPromise
}

api.interceptors.request.use(function (config) {
  if (accessToken) {
    config.headers.Authorization = 'Bearer ' + accessToken
  }
  return config
})

api.interceptors.response.use(
  function (response) {
    return response
  },
  async function (error) {
    const config = error.config

    if (!error.response || error.response.status !== 401) {
      return Promise.reject(error)
    }
    if (!config || config._retry || shouldSkipRefresh(config.url)) {
      return Promise.reject(error)
    }

    config._retry = true

    try {
      await refreshSession()
    } catch (refreshError) {
      accessToken = null
      if (onSessionLost) {
        onSessionLost()
      }
      return Promise.reject(error)
    }

    return api(config)
  }
)
