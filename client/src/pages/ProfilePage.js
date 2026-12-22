import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { profileSchema, changePasswordSchema, PASSWORD_MESSAGE } from '../validation/authSchemas'
import { updateMe, changePassword } from '../api/user.api'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import { useAuth } from '../hooks/useAuth'
import Field from '../components/Field'
import Alert from '../components/Alert'

export default function ProfilePage() {
  const { user, updateUser, signOutEverywhere } = useAuth()

  const [nameError, setNameError] = useState('')
  const [nameNotice, setNameNotice] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordNotice, setPasswordNotice] = useState('')

  const nameForm = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name }
  })

  const passwordForm = useForm({ resolver: zodResolver(changePasswordSchema) })

  async function onSaveName(values) {
    setNameError('')
    setNameNotice('')

    try {
      const updated = await updateMe({ name: values.name })
      updateUser(updated)
      setNameNotice('Your name has been updated.')
    } catch (error) {
      const fields = getFieldErrors(error)

      Object.keys(fields).forEach(function (field) {
        nameForm.setError(field, { type: 'server', message: fields[field] })
      })

      setNameError(getErrorMessage(error, 'Could not update your name'))
    }
  }

  async function onChangePassword(values) {
    setPasswordError('')
    setPasswordNotice('')

    try {
      await changePassword(values)
      passwordForm.reset()
      setPasswordNotice('Password changed. Other devices have been signed out.')
    } catch (error) {
      const fields = getFieldErrors(error)

      Object.keys(fields).forEach(function (field) {
        passwordForm.setError(field, { type: 'server', message: fields[field] })
      })

      setPasswordError(getErrorMessage(error, 'Could not change your password'))
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Profile</h1>
          <p className="page-subtitle">
            Signed in as {user.email}, {user.role === 'admin' ? 'admin' : 'member'}
          </p>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <h3>Your name</h3>

          <Alert kind="error">{nameError}</Alert>
          <Alert kind="success">{nameNotice}</Alert>

          <form onSubmit={nameForm.handleSubmit(onSaveName)} noValidate>
            <Field label="Name" error={nameForm.formState.errors.name && nameForm.formState.errors.name.message}>
              <input
                className={nameForm.formState.errors.name ? 'input has-error' : 'input'}
                type="text"
                {...nameForm.register('name')}
              />
            </Field>

            <button type="submit" className="btn" disabled={nameForm.formState.isSubmitting}>
              {nameForm.formState.isSubmitting ? 'Saving...' : 'Save name'}
            </button>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <h3>Change password</h3>
          <p className="muted">Changing it signs you out of every other device.</p>

          <Alert kind="error">{passwordError}</Alert>
          <Alert kind="success">{passwordNotice}</Alert>

          <form onSubmit={passwordForm.handleSubmit(onChangePassword)} noValidate>
            <Field
              label="Current password"
              error={
                passwordForm.formState.errors.currentPassword &&
                passwordForm.formState.errors.currentPassword.message
              }
            >
              <input
                className={passwordForm.formState.errors.currentPassword ? 'input has-error' : 'input'}
                type="password"
                autoComplete="current-password"
                {...passwordForm.register('currentPassword')}
              />
            </Field>

            <Field
              label="New password"
              hint={PASSWORD_MESSAGE}
              error={
                passwordForm.formState.errors.newPassword &&
                passwordForm.formState.errors.newPassword.message
              }
            >
              <input
                className={passwordForm.formState.errors.newPassword ? 'input has-error' : 'input'}
                type="password"
                autoComplete="new-password"
                {...passwordForm.register('newPassword')}
              />
            </Field>

            <Field
              label="Confirm new password"
              error={
                passwordForm.formState.errors.confirmPassword &&
                passwordForm.formState.errors.confirmPassword.message
              }
            >
              <input
                className={passwordForm.formState.errors.confirmPassword ? 'input has-error' : 'input'}
                type="password"
                autoComplete="new-password"
                {...passwordForm.register('confirmPassword')}
              />
            </Field>

            <button type="submit" className="btn" disabled={passwordForm.formState.isSubmitting}>
              {passwordForm.formState.isSubmitting ? 'Saving...' : 'Change password'}
            </button>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <h3>Sessions</h3>
          <p className="muted">Sign out everywhere, including this device.</p>

          <button type="button" className="btn btn-danger" onClick={signOutEverywhere}>
            Sign out of all devices
          </button>
        </div>
      </div>
    </>
  )
}
