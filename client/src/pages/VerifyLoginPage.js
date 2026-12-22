import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import { otpSchema } from '../validation/authSchemas'
import { verifyLogin, resendOtp } from '../api/auth.api'
import { getErrorMessage, getStatus } from '../utils/errors'
import { useAuth } from '../hooks/useAuth'
import { useCountdown } from '../hooks/useCountdown'
import Field from '../components/Field'
import Alert from '../components/Alert'

export default function VerifyLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn } = useAuth()

  const state = location.state || {}
  const challengeId = state.challengeId
  const email = state.email
  const from = state.from || '/'

  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const { remaining, isWaiting, start } = useCountdown(60)

  useEffect(
    function () {
      start()
    },
    [start]
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({ resolver: zodResolver(otpSchema) })

  if (!challengeId) {
    return <Navigate to="/login" replace />
  }

  function backToLogin(message) {
    navigate('/login', { replace: true, state: { from: from, expired: message } })
  }

  async function onSubmit(values) {
    setFormError('')
    setNotice('')

    try {
      const data = await verifyLogin({ challengeId: challengeId, otp: values.otp })
      signIn(data)
      navigate(from, { replace: true })
    } catch (error) {
      if (getStatus(error) === 401) {
        backToLogin(getErrorMessage(error, 'Your login session expired'))
        return
      }
      setFormError(getErrorMessage(error, 'That code did not work'))
    }
  }

  async function onResend() {
    setFormError('')
    setNotice('')
    start()

    try {
      await resendOtp({ challengeId: challengeId, purpose: 'login' })
      setNotice('A new code is on its way.')
    } catch (error) {
      if (getStatus(error) === 401) {
        backToLogin(getErrorMessage(error, 'Your login session expired'))
        return
      }
      setFormError(getErrorMessage(error, 'Could not send a new code'))
    }
  }

  return (
    <div className="auth-screen">
      <div className="card auth-card">
        <div className="card-body">
          <h2>One more step</h2>
          <p className="page-subtitle">
            We sent a 6-digit code to <strong>{email}</strong>. It expires in 5 minutes.
          </p>

          <Alert kind="error">{formError}</Alert>
          <Alert kind="success">{notice}</Alert>

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <Field label="Login code" error={errors.otp && errors.otp.message}>
              <input
                className={errors.otp ? 'input has-error' : 'input'}
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                {...register('otp')}
              />
            </Field>

            <button type="submit" className="btn btn-block" disabled={isSubmitting}>
              {isSubmitting ? 'Verifying...' : 'Sign in'}
            </button>
          </form>

          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={onResend}
            disabled={isWaiting}
          >
            {isWaiting ? 'Resend code in ' + remaining + 's' : 'Resend code'}
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={function () {
              backToLogin('')
            }}
          >
            Start over
          </button>
        </div>
      </div>
    </div>
  )
}
