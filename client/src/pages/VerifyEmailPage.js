import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom'
import { otpSchema } from '../validation/authSchemas'
import { verifyEmail, resendOtp } from '../api/auth.api'
import { getErrorMessage } from '../utils/errors'
import { useCountdown } from '../hooks/useCountdown'
import Field from '../components/Field'
import Alert from '../components/Alert'

export default function VerifyEmailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const email = location.state ? location.state.email : null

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

  if (!email) {
    return <Navigate to="/register" replace />
  }

  async function onSubmit(values) {
    setFormError('')
    setNotice('')

    try {
      await verifyEmail({ email: email, otp: values.otp })
      navigate('/login', { replace: true })
    } catch (error) {
      setFormError(getErrorMessage(error, 'That code did not work'))
    }
  }

  async function onResend() {
    setFormError('')
    setNotice('')
    start()

    try {
      await resendOtp({ email: email, purpose: 'register' })
      setNotice('A new code is on its way.')
    } catch (error) {
      setFormError(getErrorMessage(error, 'Could not send a new code'))
    }
  }

  return (
    <div className="auth-screen">
      <div className="card auth-card">
        <div className="card-body">
          <h2>Check your email</h2>
          <p className="page-subtitle">
            We sent a 6-digit code to <strong>{email}</strong>. It expires in 5 minutes.
          </p>

          <Alert kind="error">{formError}</Alert>
          <Alert kind="success">{notice}</Alert>

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <Field label="Verification code" error={errors.otp && errors.otp.message}>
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
              {isSubmitting ? 'Verifying...' : 'Verify email'}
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

          <p className="muted auth-foot">
            Wrong address? <Link to="/register">Register again</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
