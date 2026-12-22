import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Section 2.2, Option B: Google reCAPTCHA v2.
 *
 * The client renders the "I'm not a robot" checkbox with the public site key and
 * posts the resulting token. The token is only ever verified here, server-side,
 * against Google with the secret key. Google rejects a token that has already
 * been redeemed, which is what makes an answer single use.
 */
export const getCaptchaConfig = () => {
  if (!env.recaptcha.siteKey) {
    throw new ApiError(500, 'Captcha is not configured on the server');
  }
  return { provider: 'recaptcha-v2', siteKey: env.recaptcha.siteKey };
};

export const verifyCaptcha = async (token, remoteIp) => {
  if (!env.recaptcha.secretKey) {
    throw new ApiError(500, 'Captcha is not configured on the server');
  }
  if (!token) {
    throw ApiError.badRequest('Captcha verification failed');
  }

  const params = new URLSearchParams({
    secret: env.recaptcha.secretKey,
    response: token,
  });
  if (remoteIp) params.set('remoteip', remoteIp);

  let result;
  try {
    const response = await fetch(env.recaptcha.verifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params,
      signal: AbortSignal.timeout(10_000),
    });
    result = await response.json();
  } catch {
    throw new ApiError(502, 'Could not reach the captcha service, please try again');
  }

  if (!result.success) {
    // Codes such as timeout-or-duplicate mean the token expired or was reused.
    throw ApiError.badRequest('Captcha verification failed');
  }
};
