import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom'
import { resetPasswordSchema, PASSWORD_MESSAGE } from '../validation/authSchemas'
import { resetPassword } from '../api/auth.api'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import Field from '../components/Field'
import Alert from '../components/Alert'

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const location = useLocation()

  const state = location.state || {}
  const challengeId = state.challengeId
  const email = state.email

  const [formError, setFormError] = useState('')

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm({ resolver: zodResolver(resetPasswordSchema) })

  if (!challengeId) {
    return <Navigate to="/forgot-password" replace />
  }

  async function onSubmit(values) {
    setFormError('')

    try {
      await resetPassword({
        challengeId: challengeId,
        otp: values.otp,
        password: values.password,
        confirmPassword: values.confirmPassword
      })
      navigate('/login', { replace: true })
    } catch (error) {
      const fields = getFieldErrors(error)

      Object.keys(fields).forEach(function (field) {
        setError(field, { type: 'server', message: fields[field] })
      })

      setFormError(getErrorMessage(error, 'Could not reset your password'))
    }
  }

  return (
    <div className="auth-screen">
      <div className="card auth-card">
        <div className="card-body">
          <h2>Choose a new password</h2>
          <p className="page-subtitle">
            Enter the code we sent to <strong>{email}</strong> and your new password.
          </p>

          <Alert kind="error">{formError}</Alert>

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <Field label="Reset code" error={errors.otp && errors.otp.message}>
              <input
                className={errors.otp ? 'input has-error' : 'input'}
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                {...register('otp')}
              />
            </Field>

            <Field
              label="New password"
              error={errors.password && errors.password.message}
              hint={PASSWORD_MESSAGE}
            >
              <input
                className={errors.password ? 'input has-error' : 'input'}
                type="password"
                autoComplete="new-password"
                {...register('password')}
              />
            </Field>

            <Field
              label="Confirm new password"
              error={errors.confirmPassword && errors.confirmPassword.message}
            >
              <input
                className={errors.confirmPassword ? 'input has-error' : 'input'}
                type="password"
                autoComplete="new-password"
                {...register('confirmPassword')}
              />
            </Field>

            <button type="submit" className="btn btn-block" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Reset password'}
            </button>
          </form>

          <p className="muted auth-foot">
            <Link to="/forgot-password">Start over</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
