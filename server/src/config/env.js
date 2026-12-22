import 'dotenv/config'

function required(key) {
  const value = process.env[key]
  if (!value) {
    throw new Error('Missing required environment variable: ' + key)
  }
  return value
}

function num(key, fallback) {
  const raw = process.env[key]
  if (raw === undefined || raw === '') return fallback

  const parsed = Number(raw)
  if (Number.isNaN(parsed)) {
    throw new Error('Environment variable ' + key + ' must be a number')
  }
  return parsed
}

function bool(key, fallback) {
  const raw = process.env[key]
  if (raw === undefined || raw === '') return fallback

  return raw === 'true' || raw === '1'
}

function text(key, fallback) {
  const raw = process.env[key]
  if (raw === undefined || raw === '') return fallback

  return raw
}

export const env = {
  nodeEnv: text('NODE_ENV', 'development'),
  isProduction: process.env.NODE_ENV === 'production',
  port: num('PORT', 5000),
  clientOrigin: text('CLIENT_ORIGIN', 'http://localhost:3000'),
  trustProxy: bool('TRUST_PROXY', false),

  db: {
    host: text('DB_HOST', '127.0.0.1'),
    port: num('DB_PORT', 3306),
    name: text('DB_NAME', 'taskflow'),
    user: text('DB_USER', 'root'),
    password: text('DB_PASSWORD', ''),
    logging: bool('DB_LOGGING', false),
    allowPublicKeyRetrieval: bool('DB_ALLOW_PUBLIC_KEY_RETRIEVAL', false)
  },

  bcryptRounds: num('BCRYPT_ROUNDS', 12),

  accessToken: {
    secret: required('JWT_ACCESS_SECRET'),
    expiresIn: text('JWT_ACCESS_EXPIRES_IN', '15m')
  },

  refreshToken: {
    expiresDays: num('REFRESH_TOKEN_EXPIRES_DAYS', 7),
    cookieName: text('REFRESH_COOKIE_NAME', 'tf_rt'),
    cookieSecure: bool('REFRESH_COOKIE_SECURE', false),
    cookieSameSite: text('REFRESH_COOKIE_SAMESITE', 'lax')
  },

  otp: {
    expiresMinutes: num('OTP_EXPIRES_MINUTES', 5),
    maxAttempts: num('OTP_MAX_ATTEMPTS', 3),
    resendCooldownSeconds: num('OTP_RESEND_COOLDOWN_SECONDS', 60)
  },

  recaptcha: {
    siteKey: text('RECAPTCHA_SITE_KEY', ''),
    secretKey: text('RECAPTCHA_SECRET_KEY', ''),
    verifyUrl: 'https://www.google.com/recaptcha/api/siteverify'
  },

  lockout: {
    maxFailedAttempts: num('LOGIN_MAX_FAILED_ATTEMPTS', 5),
    lockMinutes: num('LOGIN_LOCK_MINUTES', 15)
  },

  authRateLimit: {
    windowMs: num('AUTH_RATE_LIMIT_WINDOW_MS', 60000),
    max: num('AUTH_RATE_LIMIT_MAX', 10),
    sessionMax: num('AUTH_SESSION_RATE_LIMIT_MAX', 60)
  },

  mail: {
    host: text('SMTP_HOST', ''),
    port: num('SMTP_PORT', 587),
    secure: bool('SMTP_SECURE', false),
    user: text('SMTP_USER', ''),
    pass: text('SMTP_PASS', ''),
    from: text('MAIL_FROM', 'TaskFlow <no-reply@taskflow.local>')
  },

  seedAdmin: {
    name: text('SEED_ADMIN_NAME', 'TaskFlow Admin'),
    email: text('SEED_ADMIN_EMAIL', 'admin@taskflow.local'),
    password: text('SEED_ADMIN_PASSWORD', 'Admin@12345')
  }
}
