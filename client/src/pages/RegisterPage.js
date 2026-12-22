import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { registerSchema, PASSWORD_MESSAGE } from '../validation/authSchemas'
import { register as registerUser } from '../api/auth.api'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import Field from '../components/Field'
import Alert from '../components/Alert'
import Captcha from '../components/Captcha'
import AuthShell from '../components/AuthShell'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaKey, setCaptchaKey] = useState(0)
  const [captchaError, setCaptchaError] = useState('')
  const [formError, setFormError] = useState('')

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm({ resolver: zodResolver(registerSchema) })

  async function onSubmit(values) {
    setFormError('')
    setCaptchaError('')

    if (!captchaToken) {
      setCaptchaError('Please complete the captcha')
      return
    }

    try {
      await registerUser({ ...values, captchaToken: captchaToken })
      navigate('/verify-email', { state: { email: values.email } })
    } catch (error) {
      const fields = getFieldErrors(error)

      Object.keys(fields).forEach(function (field) {
        setError(field, { type: 'server', message: fields[field] })
      })

      setFormError(getErrorMessage(error, 'Could not create your account'))
      setCaptchaToken('')
      setCaptchaKey(captchaKey + 1)
    }
  }

  return (
    <AuthShell
      lede="Plan, assign and track your team's work."
      steps={['Your details', 'Email code']}
      current={1}
    >
      <h2>Create your account</h2>
      <p className="page-subtitle">You will confirm your email with a code on the next step.</p>

      <Alert kind="error">{formError}</Alert>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="Name" error={errors.name && errors.name.message}>
          <input
            className={errors.name ? 'input has-error' : 'input'}
            type="text"
            autoComplete="name"
            {...register('name')}
          />
        </Field>

        <Field label="Email" error={errors.email && errors.email.message}>
          <input
            className={errors.email ? 'input has-error' : 'input'}
            type="email"
            autoComplete="email"
            {...register('email')}
          />
        </Field>

        <Field
          label="Password"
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
          label="Confirm password"
          error={errors.confirmPassword && errors.confirmPassword.message}
        >
          <input
            className={errors.confirmPassword ? 'input has-error' : 'input'}
            type="password"
            autoComplete="new-password"
            {...register('confirmPassword')}
          />
        </Field>

        <Field label="Captcha" error={captchaError}>
          <Captcha onChange={setCaptchaToken} resetKey={captchaKey} />
        </Field>

        <button type="submit" className="btn btn-block" disabled={isSubmitting}>
          {isSubmitting ? 'Creating...' : 'Create account'}
        </button>
      </form>

      <p className="muted auth-foot">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthShell>
  )
}
