import { Op } from 'sequelize'
import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'
import { hashPassword, verifyPassword } from '../utils/password.js'
import {
  generateOtpCode,
  generateChallengeId,
  hashOtpCode,
  verifyOtpCode,
  otpExpiryDate
} from '../utils/otp.js'
import {
  signAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  refreshTokenExpiryDate
} from '../utils/tokens.js'
import { User, Otp, RefreshToken, OTP_PURPOSE, sequelize } from '../models/index.js'
import { sendRegistrationOtp, sendLoginOtp, sendPasswordResetOtp } from './mail.service.js'

const INVALID_CREDENTIALS = 'Invalid email or password'

const EXPIRED_CHALLENGE = 'Login session has expired. Please log in again.'

const EXPIRED_RESET = 'This reset request has expired. Please start again.'

const DUMMY_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEe.6gGqV6qQ1QmLQ8Z6S2YQ1v5cJ9r5Z0a'

async function issueOtp(user, purpose, existingChallengeId) {
  await Otp.update(
    { consumedAt: new Date() },
    { where: { userId: user.id, purpose: purpose, consumedAt: null } }
  )

  const code = generateOtpCode()

  let challengeId = existingChallengeId
  if (!challengeId) {
    challengeId = generateChallengeId()
  }

  await Otp.create({
    userId: user.id,
    purpose: purpose,
    challengeId: challengeId,
    codeHash: await hashOtpCode(code),
    expiresAt: otpExpiryDate(),
    attempts: 0
  })

  return { code: code, challengeId: challengeId }
}

async function deliverOtp(user, purpose, code) {
  if (purpose === OTP_PURPOSE.REGISTER) {
    await sendRegistrationOtp(user, code)
  } else if (purpose === OTP_PURPOSE.RESET) {
    await sendPasswordResetOtp(user, code)
  } else {
    await sendLoginOtp(user, code)
  }
}

function findActiveOtpByChallenge(challengeId, purpose) {
  return Otp.findOne({
    where: { challengeId: challengeId, purpose: purpose, consumedAt: null },
    order: [['createdAt', 'DESC']]
  })
}

function findActiveOtp(userId, purpose) {
  return Otp.findOne({
    where: { userId: userId, purpose: purpose, consumedAt: null },
    order: [['createdAt', 'DESC']]
  })
}

function findActiveLoginOtp(challengeId) {
  return findActiveOtpByChallenge(challengeId, OTP_PURPOSE.LOGIN)
}

async function consumeOtp(otp, code) {
  if (!otp) {
    throw ApiError.badRequest('No active code. Please request a new one.')
  }
  if (otp.isExpired()) {
    throw ApiError.badRequest('Code has expired. Please request a new one.')
  }
  if (otp.attempts >= env.otp.maxAttempts) {
    throw ApiError.badRequest('Too many incorrect attempts. Please request a new one.')
  }

  const matches = await verifyOtpCode(code, otp.codeHash)

  if (!matches) {
    otp.attempts = otp.attempts + 1
    if (otp.attempts >= env.otp.maxAttempts) {
      otp.consumedAt = new Date()
    }
    await otp.save()

    const remaining = env.otp.maxAttempts - otp.attempts

    if (remaining === 1) {
      throw ApiError.badRequest('Invalid code. 1 attempt remaining.')
    }
    if (remaining > 1) {
      throw ApiError.badRequest('Invalid code. ' + remaining + ' attempts remaining.')
    }
    throw ApiError.badRequest('Invalid code. Please request a new one.')
  }

  otp.consumedAt = new Date()
  await otp.save()
}

async function checkResendCooldown(user, purpose) {
  const latest = await Otp.findOne({
    where: { userId: user.id, purpose: purpose },
    order: [['createdAt', 'DESC']]
  })

  if (!latest) return

  const elapsedSeconds = (Date.now() - latest.createdAt.getTime()) / 1000
  const remaining = Math.ceil(env.otp.resendCooldownSeconds - elapsedSeconds)

  if (remaining > 0) {
    throw ApiError.tooManyRequests('Please wait ' + remaining + 's before requesting a new code')
  }
}

async function startSession(user) {
  const refreshToken = generateRefreshToken()

  await RefreshToken.create({
    userId: user.id,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: refreshTokenExpiryDate()
  })

  return {
    accessToken: signAccessToken(user),
    refreshToken: refreshToken
  }
}

export function revokeAllSessions(userId, options = {}) {
  return RefreshToken.update(
    { revokedAt: new Date() },
    { where: { userId: userId, revokedAt: null }, ...options }
  )
}

export async function register({ name, email, password }) {
  const existing = await User.findOne({ where: { email: email } })
  if (existing) {
    throw ApiError.conflict('An account with this email already exists')
  }

  const user = await User.create({
    name: name,
    email: email,
    passwordHash: await hashPassword(password),
    role: 'member',
    isVerified: false
  })

  const issued = await issueOtp(user, OTP_PURPOSE.REGISTER)
  await deliverOtp(user, OTP_PURPOSE.REGISTER, issued.code)

  return { email: user.email }
}

export async function verifyEmail({ email, otp }) {
  const user = await User.findOne({ where: { email: email } })

  if (!user) {
    throw ApiError.badRequest('Invalid verification request')
  }
  if (user.isVerified) {
    throw ApiError.badRequest('Account is already verified')
  }

  const record = await findActiveOtp(user.id, OTP_PURPOSE.REGISTER)
  await consumeOtp(record, otp)

  user.isVerified = true
  await user.save()
}

async function resendRegisterOtp(email) {
  const user = await User.findOne({ where: { email: email } })

  if (!user) return
  if (user.isVerified) return

  await checkResendCooldown(user, OTP_PURPOSE.REGISTER)

  const issued = await issueOtp(user, OTP_PURPOSE.REGISTER)
  await deliverOtp(user, OTP_PURPOSE.REGISTER, issued.code)
}

async function resendLoginOtp(challengeId) {
  const record = await findActiveLoginOtp(challengeId)

  if (!record) {
    throw ApiError.unauthorized(EXPIRED_CHALLENGE)
  }
  if (record.isExpired()) {
    throw ApiError.unauthorized(EXPIRED_CHALLENGE)
  }

  const user = await User.findByPk(record.userId)

  if (!user || !user.isVerified) {
    throw ApiError.unauthorized(EXPIRED_CHALLENGE)
  }

  await checkResendCooldown(user, OTP_PURPOSE.LOGIN)

  const issued = await issueOtp(user, OTP_PURPOSE.LOGIN, challengeId)
  await deliverOtp(user, OTP_PURPOSE.LOGIN, issued.code)
}

export function resendOtp({ email, challengeId, purpose }) {
  if (purpose === OTP_PURPOSE.LOGIN) {
    return resendLoginOtp(challengeId)
  }

  return resendRegisterOtp(email)
}

function lockMessage(user) {
  const milliseconds = user.lockedUntil.getTime() - Date.now()
  const minutes = Math.ceil(milliseconds / 60000)

  if (minutes === 1) {
    return 'Account is temporarily locked. Try again in 1 minute.'
  }

  return 'Account is temporarily locked. Try again in ' + minutes + ' minutes.'
}

export async function login({ email, password }) {
  const user = await User.findOne({ where: { email: email } })

  if (!user) {
    await verifyPassword(password, DUMMY_HASH)
    throw ApiError.unauthorized(INVALID_CREDENTIALS)
  }

  const passwordMatches = await verifyPassword(password, user.passwordHash)
  const locked = user.isLocked()

  if (!passwordMatches) {
    if (!locked) {
      user.failedLoginAttempts = user.failedLoginAttempts + 1

      if (user.failedLoginAttempts >= env.lockout.maxFailedAttempts) {
        user.lockedUntil = new Date(Date.now() + env.lockout.lockMinutes * 60000)
        user.failedLoginAttempts = 0
      }

      await user.save()
    }

    throw ApiError.unauthorized(INVALID_CREDENTIALS)
  }

  if (locked) {
    throw ApiError.tooManyRequests(lockMessage(user))
  }

  user.failedLoginAttempts = 0
  user.lockedUntil = null
  await user.save()

  if (!user.isVerified) {
    const registerOtp = await issueOtp(user, OTP_PURPOSE.REGISTER)
    await deliverOtp(user, OTP_PURPOSE.REGISTER, registerOtp.code)
    throw ApiError.forbidden('Account is not verified. A new verification code has been sent.')
  }

  const issued = await issueOtp(user, OTP_PURPOSE.LOGIN)
  await deliverOtp(user, OTP_PURPOSE.LOGIN, issued.code)

  return { challengeId: issued.challengeId }
}

export async function verifyLogin({ challengeId, otp }) {
  const record = await findActiveLoginOtp(challengeId)

  if (!record) {
    throw ApiError.unauthorized(EXPIRED_CHALLENGE)
  }

  const user = await User.findByPk(record.userId)

  if (!user || !user.isVerified) {
    throw ApiError.unauthorized(EXPIRED_CHALLENGE)
  }
  if (user.isLocked()) {
    throw ApiError.tooManyRequests('Account is temporarily locked')
  }

  await consumeOtp(record, otp)

  const session = await startSession(user)

  return {
    user: user,
    accessToken: session.accessToken,
    refreshToken: session.refreshToken
  }
}

export async function refresh(presentedToken) {
  if (!presentedToken) {
    throw ApiError.unauthorized('Refresh token missing')
  }

  const tokenHash = hashRefreshToken(presentedToken)
  const stored = await RefreshToken.findOne({ where: { tokenHash: tokenHash } })

  if (!stored) {
    throw ApiError.unauthorized('Invalid refresh token')
  }

  if (stored.revokedAt !== null) {
    await revokeAllSessions(stored.userId)
    throw ApiError.unauthorized('Refresh token reuse detected. All sessions revoked.')
  }

  if (stored.expiresAt <= new Date()) {
    throw ApiError.unauthorized('Refresh token expired')
  }

  const user = await User.findByPk(stored.userId)
  if (!user || !user.isVerified) {
    throw ApiError.unauthorized('Invalid refresh token')
  }

  const newRefreshToken = generateRefreshToken()
  let claimed = false

  await sequelize.transaction(async function (transaction) {
    const [affected] = await RefreshToken.update(
      { revokedAt: new Date() },
      { where: { id: stored.id, revokedAt: null }, transaction: transaction }
    )

    if (affected === 0) {
      return
    }

    claimed = true

    await RefreshToken.create(
      {
        userId: user.id,
        tokenHash: hashRefreshToken(newRefreshToken),
        expiresAt: refreshTokenExpiryDate()
      },
      { transaction: transaction }
    )
  })

  if (!claimed) {
    await revokeAllSessions(stored.userId)
    throw ApiError.unauthorized('Refresh token reuse detected. All sessions revoked.')
  }

  return {
    user: user,
    accessToken: signAccessToken(user),
    refreshToken: newRefreshToken
  }
}

export async function forgotPassword({ email }) {
  const user = await User.findOne({ where: { email: email } })

  if (!user || !user.isVerified) {
    return { challengeId: generateChallengeId() }
  }

  const issued = await issueOtp(user, OTP_PURPOSE.RESET)
  await deliverOtp(user, OTP_PURPOSE.RESET, issued.code)

  return { challengeId: issued.challengeId }
}

export async function resetPassword({ challengeId, otp, password }) {
  const record = await findActiveOtpByChallenge(challengeId, OTP_PURPOSE.RESET)

  if (!record) {
    throw ApiError.unauthorized(EXPIRED_RESET)
  }

  const user = await User.findByPk(record.userId)

  if (!user || !user.isVerified) {
    throw ApiError.unauthorized(EXPIRED_RESET)
  }

  await consumeOtp(record, otp)

  const sameAsOld = await verifyPassword(password, user.passwordHash)
  if (sameAsOld) {
    throw ApiError.badRequest('New password must be different from the current one')
  }

  await sequelize.transaction(async function (transaction) {
    user.passwordHash = await hashPassword(password)
    user.failedLoginAttempts = 0
    user.lockedUntil = null
    await user.save({ transaction: transaction })

    await RefreshToken.destroy({
      where: { userId: user.id },
      transaction: transaction
    })
  })
}

export function logoutAll(userId) {
  return RefreshToken.destroy({ where: { userId: userId } })
}

export async function logout(presentedToken) {
  if (!presentedToken) return

  await RefreshToken.destroy({
    where: { tokenHash: hashRefreshToken(presentedToken) }
  })
}

export function purgeExpiredTokens() {
  return RefreshToken.destroy({
    where: { expiresAt: { [Op.lt]: new Date() } }
  })
}
