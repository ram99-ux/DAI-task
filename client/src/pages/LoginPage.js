import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { loginSchema } from '../validation/authSchemas'
import { login } from '../api/auth.api'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import Field from '../components/Field'
import Alert from '../components/Alert'
import Captcha from '../components/Captcha'
import AuthShell from '../components/AuthShell'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaKey, setCaptchaKey] = useState(0)
  const [captchaError, setCaptchaError] = useState('')
  const state = location.state || {}
  const from = state.from || '/'
  const [formError, setFormError] = useState(state.expired || '')

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm({ resolver: zodResolver(loginSchema) })

  async function onSubmit(values) {
    setFormError('')
    setCaptchaError('')

    if (!captchaToken) {
      setCaptchaError('Please complete the captcha')
      return
    }

    try {
      const data = await login({ ...values, captchaToken: captchaToken })

      navigate('/verify-login', {
        state: { challengeId: data.challengeId, email: values.email, from: from }
      })
    } catch (error) {
      const fields = getFieldErrors(error)

      Object.keys(fields).forEach(function (field) {
        setError(field, { type: 'server', message: fields[field] })
      })

      setFormError(getErrorMessage(error, 'Could not sign you in'))
      setCaptchaToken('')
      setCaptchaKey(captchaKey + 1)
    }
  }

  return (
    <AuthShell
      lede="Plan, assign and track your team's work."
      steps={['Password and captcha', 'Email code']}
      current={1}
    >
      <h2>Sign in</h2>
      <p className="page-subtitle">Enter your password to get a code by email.</p>

      <Alert kind="error">{formError}</Alert>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="Email" error={errors.email && errors.email.message}>
          <input
            className={errors.email ? 'input has-error' : 'input'}
            type="email"
            autoComplete="email"
            {...register('email')}
          />
        </Field>

        <Field label="Password" error={errors.password && errors.password.message}>
          <input
            className={errors.password ? 'input has-error' : 'input'}
            type="password"
            autoComplete="current-password"
            {...register('password')}
          />
        </Field>

        <Field label="Captcha" error={captchaError}>
          <Captcha onChange={setCaptchaToken} resetKey={captchaKey} />
        </Field>

        <button type="submit" className="btn btn-block" disabled={isSubmitting}>
          {isSubmitting ? 'Checking...' : 'Continue'}
        </button>
      </form>

      <p className="muted auth-foot">
        <Link to="/forgot-password">Forgot your password?</Link>
      </p>
      <p className="muted auth-foot">
        No account yet? <Link to="/register">Create one</Link>
      </p>
    </AuthShell>
  )
}
