import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { taskSchema } from '../validation/taskSchemas'
import { createTask, updateTask } from '../api/task.api'
import { listUsers } from '../api/user.api'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import { useAuth } from '../hooks/useAuth'
import { toDateInput, todayInput } from '../utils/format'
import Field from './Field'
import Alert from './Alert'

function buildDefaults(task, currentUser) {
  if (!task) {
    return {
      title: '',
      description: '',
      status: 'todo',
      priority: 'medium',
      dueDate: '',
      assigneeId: String(currentUser.id)
    }
  }

  return {
    title: task.title,
    description: task.description || '',
    status: task.status,
    priority: task.priority,
    dueDate: toDateInput(task.dueDate),
    assigneeId: String(task.assigneeId)
  }
}

export default function TaskFormDialog({ task, onClose, onSaved }) {
  const { user, isAdmin } = useAuth()
  const [formError, setFormError] = useState('')
  const [members, setMembers] = useState([])

  const isEditing = Boolean(task)
  const canEditAllFields = !isEditing || isAdmin || task.createdBy.id === user.id

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: buildDefaults(task, user)
  })

  useEffect(
    function () {
      if (!isAdmin) return

      let active = true

      listUsers()
        .then(function (users) {
          if (!active) return
          setMembers(users)
        })
        .catch(function () {
          if (!active) return
          setMembers([])
        })

      return function () {
        active = false
      }
    },
    [isAdmin]
  )

  async function onSubmit(values) {
    setFormError('')

    const payload = {
      title: values.title,
      description: values.description,
      status: values.status,
      priority: values.priority
    }

    if (values.dueDate) {
      payload.dueDate = values.dueDate
    } else if (isEditing && task.dueDate) {
      payload.dueDate = null
    }
    if (isAdmin) {
      payload.assigneeId = Number(values.assigneeId)
    }

    try {
      if (isEditing) {
        const allowed = canEditAllFields ? payload : { status: values.status }
        await updateTask(task.id, allowed)
      } else {
        await createTask(payload)
      }
      onSaved()
    } catch (error) {
      const fields = getFieldErrors(error)

      Object.keys(fields).forEach(function (field) {
        setError(field, { type: 'server', message: fields[field] })
      })

      setFormError(getErrorMessage(error, 'Could not save the task'))
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal modal-wide"
        onClick={function (event) {
          event.stopPropagation()
        }}
      >
        <h3>{isEditing ? 'Edit task' : 'New task'}</h3>

        {isEditing && !canEditAllFields ? (
          <Alert kind="info">This task is assigned to you, so you can change its status.</Alert>
        ) : null}

        <Alert kind="error">{formError}</Alert>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <Field label="Title" error={errors.title && errors.title.message}>
            <input
              className={errors.title ? 'input has-error' : 'input'}
              type="text"
              disabled={!canEditAllFields}
              {...register('title')}
            />
          </Field>

          <Field label="Description" error={errors.description && errors.description.message}>
            <textarea
              className={errors.description ? 'textarea has-error' : 'textarea'}
              rows={3}
              disabled={!canEditAllFields}
              {...register('description')}
            />
          </Field>

          <div className="row row-split">
            <Field label="Status" error={errors.status && errors.status.message}>
              <select className="select" {...register('status')}>
                <option value="todo">To do</option>
                <option value="in_progress">In progress</option>
                <option value="done">Done</option>
              </select>
            </Field>

            <Field label="Priority" error={errors.priority && errors.priority.message}>
              <select className="select" disabled={!canEditAllFields} {...register('priority')}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </Field>
          </div>

          <div className="row row-split">
            <Field
              label="Due date"
              error={errors.dueDate && errors.dueDate.message}
              hint={isEditing ? '' : 'Cannot be in the past'}
            >
              <input
                className={errors.dueDate ? 'input has-error' : 'input'}
                type="date"
                min={isEditing ? undefined : todayInput()}
                disabled={!canEditAllFields}
                {...register('dueDate')}
              />
            </Field>

            <Field
              label="Assignee"
              error={errors.assigneeId && errors.assigneeId.message}
              hint={isAdmin ? '' : 'Members are assigned their own tasks'}
            >
              {isAdmin && members.length === 0 ? (
                <select className="select" disabled>
                  <option>Loading the team...</option>
                </select>
              ) : (
                <select className="select" disabled={!isAdmin} {...register('assigneeId')}>
                  {isAdmin ? (
                    members.map(function (member) {
                      return (
                        <option key={member.id} value={String(member.id)}>
                          {member.name}
                        </option>
                      )
                    })
                  ) : (
                    <option value={String(user.id)}>{user.name}</option>
                  )}
                </select>
              )}
            </Field>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Save task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
