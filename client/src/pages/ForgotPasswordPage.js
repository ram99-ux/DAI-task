import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { forgotPasswordSchema } from '../validation/authSchemas'
import { forgotPassword } from '../api/auth.api'
import { getErrorMessage } from '../utils/errors'
import Field from '../components/Field'
import Alert from '../components/Alert'
import Captcha from '../components/Captcha'

export default function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaKey, setCaptchaKey] = useState(0)
  const [captchaError, setCaptchaError] = useState('')
  const [formError, setFormError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({ resolver: zodResolver(forgotPasswordSchema) })

  async function onSubmit(values) {
    setFormError('')
    setCaptchaError('')

    if (!captchaToken) {
      setCaptchaError('Please complete the captcha')
      return
    }

    try {
      const data = await forgotPassword({ email: values.email, captchaToken: captchaToken })
      navigate('/reset-password', {
        state: { challengeId: data.challengeId, email: values.email }
      })
    } catch (error) {
      setFormError(getErrorMessage(error, 'Could not start the reset'))
      setCaptchaToken('')
      setCaptchaKey(captchaKey + 1)
    }
  }

  return (
    <div className="auth-screen">
      <div className="card auth-card">
        <div className="card-body">
          <h2>Reset your password</h2>
          <p className="page-subtitle">
            Enter your email and we will send a 6-digit reset code.
          </p>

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

            <Field label="Captcha" error={captchaError}>
              <Captcha onChange={setCaptchaToken} resetKey={captchaKey} />
            </Field>

            <button type="submit" className="btn btn-block" disabled={isSubmitting}>
              {isSubmitting ? 'Sending...' : 'Send reset code'}
            </button>
          </form>

          <p className="muted auth-foot">
            Remembered it? <Link to="/login">Back to sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
