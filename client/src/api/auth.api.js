import { api } from './client'

export function getCaptchaConfig() {
  return api.get('/auth/captcha').then(function (response) {
    return response.data.data
  })
}

export function register(payload) {
  return api.post('/auth/register', payload).then(function (response) {
    return response.data
  })
}

export function verifyEmail(payload) {
  return api.post('/auth/verify-email', payload).then(function (response) {
    return response.data
  })
}

export function resendOtp(payload) {
  return api.post('/auth/resend-otp', payload).then(function (response) {
    return response.data
  })
}

export function login(payload) {
  return api.post('/auth/login', payload).then(function (response) {
    return response.data.data
  })
}

export function verifyLogin(payload) {
  return api.post('/auth/verify-login', payload).then(function (response) {
    return response.data.data
  })
}

export function forgotPassword(payload) {
  return api.post('/auth/forgot-password', payload).then(function (response) {
    return response.data.data
  })
}

export function resetPassword(payload) {
  return api.post('/auth/reset-password', payload).then(function (response) {
    return response.data
  })
}

export function logout() {
  return api.post('/auth/logout').then(function (response) {
    return response.data
  })
}

export function logoutAll() {
  return api.post('/auth/logout-all').then(function (response) {
    return response.data
  })
}
