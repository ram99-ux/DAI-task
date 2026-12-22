import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'

export function getCaptchaConfig() {
  if (!env.recaptcha.siteKey) {
    throw new ApiError(500, 'Captcha is not configured on the server')
  }

  return { provider: 'recaptcha-v2', siteKey: env.recaptcha.siteKey }
}

export async function verifyCaptcha(token, remoteIp) {
  if (!env.recaptcha.secretKey) {
    throw new ApiError(500, 'Captcha is not configured on the server')
  }
  if (!token) {
    throw ApiError.badRequest('Captcha verification failed')
  }

  const params = new URLSearchParams()
  params.set('secret', env.recaptcha.secretKey)
  params.set('response', token)
  if (remoteIp) {
    params.set('remoteip', remoteIp)
  }

  let result

  try {
    const response = await fetch(env.recaptcha.verifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params
    })
    result = await response.json()
  } catch (error) {
    throw new ApiError(502, 'Could not reach the captcha service, please try again')
  }

  if (!result.success) {
    throw ApiError.badRequest('Captcha verification failed')
  }
}
