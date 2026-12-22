import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTasks } from '../hooks/useTasks'
import { useDebounce } from '../hooks/useDebounce'
import { useAuth } from '../hooks/useAuth'
import { deleteTask } from '../api/task.api'
import { getErrorMessage } from '../utils/errors'
import { STATUS_LABELS, PRIORITY_LABELS, formatDate, isOverdue } from '../utils/format'
import PageLoader from '../components/PageLoader'
import EmptyState from '../components/EmptyState'
import ErrorState from '../components/ErrorState'
import Pagination from '../components/Pagination'
import ConfirmDialog from '../components/ConfirmDialog'
import TaskFormDialog from '../components/TaskFormDialog'
import Alert from '../components/Alert'

export default function TasksPage() {
  const { user, isAdmin } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '')
  const debouncedSearch = useDebounce(searchInput, 400)

  const [editing, setEditing] = useState(null)
  const [isCreating, setIsCreating] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [isDeleteBusy, setIsDeleteBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  const params = useMemo(
    function () {
      return {
        page: Number(searchParams.get('page') || 1),
        search: searchParams.get('search') || '',
        status: searchParams.get('status') || '',
        priority: searchParams.get('priority') || '',
        sort: searchParams.get('sort') || 'createdAt',
        order: searchParams.get('order') || 'desc'
      }
    },
    [searchParams]
  )

  const { tasks, pagination, isLoading, error, reload } = useTasks(params)

  const setParam = useCallback(
    function (changes) {
      const next = new URLSearchParams(searchParams)

      Object.keys(changes).forEach(function (key) {
        const value = changes[key]
        if (value === '' || value === null) {
          next.delete(key)
        } else {
          next.set(key, String(value))
        }
      })

      if (!Object.prototype.hasOwnProperty.call(changes, 'page')) {
        next.delete('page')
      }

      setSearchParams(next, { replace: true })
    },
    [searchParams, setSearchParams]
  )

  useEffect(
    function () {
      const current = searchParams.get('search') || ''
      if (debouncedSearch === current) return

      setParam({ search: debouncedSearch })
    },
    [debouncedSearch, searchParams, setParam]
  )

  function canEdit(task) {
    return isAdmin || task.createdBy.id === user.id || task.assigneeId === user.id
  }

  function canDelete(task) {
    return isAdmin || task.createdBy.id === user.id
  }

  async function onConfirmDelete() {
    setIsDeleteBusy(true)
    setActionError('')

    try {
      await deleteTask(deleting.id)
      setDeleting(null)
      reload()
    } catch (requestError) {
      setActionError(getErrorMessage(requestError, 'Could not delete the task'))
      setDeleting(null)
    } finally {
      setIsDeleteBusy(false)
    }
  }

  function onSaved() {
    setIsCreating(false)
    setEditing(null)
    reload()
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Tasks</h1>
          <p className="page-subtitle">
            {isAdmin ? 'Every task in the team.' : 'Tasks you created or were assigned.'}
          </p>
        </div>

        <button
          type="button"
          className="btn"
          onClick={function () {
            setIsCreating(true)
          }}
        >
          New task
        </button>
      </div>

      <Alert kind="error">{actionError}</Alert>

      <div className="card filters">
        <div className="card-body">
          <div className="filter-row">
            <div className="field filter-grow">
              <label className="field-label">Search by title</label>
              <input
                className="input"
                type="search"
                placeholder="Type to search..."
                value={searchInput}
                onChange={function (event) {
                  setSearchInput(event.target.value)
                }}
              />
            </div>

            <div className="field">
              <label className="field-label">Status</label>
              <select
                className="select"
                value={params.status}
                onChange={function (event) {
                  setParam({ status: event.target.value })
                }}
              >
                <option value="">All</option>
                <option value="todo">To do</option>
                <option value="in_progress">In progress</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div className="field">
              <label className="field-label">Priority</label>
              <select
                className="select"
                value={params.priority}
                onChange={function (event) {
                  setParam({ priority: event.target.value })
                }}
              >
                <option value="">All</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="field">
              <label className="field-label">Sort by</label>
              <select
                className="select"
                value={params.sort}
                onChange={function (event) {
                  setParam({ sort: event.target.value })
                }}
              >
                <option value="createdAt">Created date</option>
                <option value="dueDate">Due date</option>
              </select>
            </div>

            <div className="field">
              <label className="field-label">Order</label>
              <select
                className="select"
                value={params.order}
                onChange={function (event) {
                  setParam({ order: event.target.value })
                }}
              >
                <option value="desc">Newest first</option>
                <option value="asc">Oldest first</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {isLoading ? <PageLoader label="Loading tasks..." /> : null}

      {!isLoading && error ? <ErrorState message={error} onRetry={reload} /> : null}

      {!isLoading && !error && tasks.length === 0 ? (
        <EmptyState
          title="No tasks found"
          message="Try a different search or filter, or create a new task."
        />
      ) : null}

      {!isLoading && !error && tasks.length > 0 ? (
        <div className="task-list">
          {tasks.map(function (task) {
            return (
              <article
                key={task.id}
                className={isOverdue(task) ? 'card task-card is-overdue' : 'card task-card'}
              >
                <div className="card-body">
                  <div className="task-top">
                    <h3 className="task-title">{task.title}</h3>

                    <div className="row">
                      <span className={'badge badge-' + task.status}>
                        {STATUS_LABELS[task.status]}
                      </span>
                      <span className={'badge badge-' + task.priority}>
                        {PRIORITY_LABELS[task.priority]}
                      </span>
                    </div>
                  </div>

                  {task.description ? <p className="muted">{task.description}</p> : null}

                  <dl className="task-meta">
                    <div>
                      <dt>Assignee</dt>
                      <dd>{task.assignee ? task.assignee.name : '--'}</dd>
                    </div>
                    <div>
                      <dt>Created by</dt>
                      <dd>{task.createdBy ? task.createdBy.name : '--'}</dd>
                    </div>
                    <div>
                      <dt>Due</dt>
                      <dd>
                        {formatDate(task.dueDate)}
                        {isOverdue(task) ? <span className="overdue-tag">Overdue</span> : null}
                      </dd>
                    </div>
                  </dl>

                  <div className="task-actions">
                    {canEdit(task) ? (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={function () {
                          setEditing(task)
                        }}
                      >
                        Edit
                      </button>
                    ) : null}

                    {canDelete(task) ? (
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={function () {
                          setDeleting(task)
                        }}
                      >
                        Delete
                      </button>
                    ) : null}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : null}

      {!isLoading && !error ? (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          onChange={function (nextPage) {
            setParam({ page: nextPage })
          }}
        />
      ) : null}

      {isCreating ? (
        <TaskFormDialog
          task={null}
          onClose={function () {
            setIsCreating(false)
          }}
          onSaved={onSaved}
        />
      ) : null}

      {editing ? (
        <TaskFormDialog
          task={editing}
          onClose={function () {
            setEditing(null)
          }}
          onSaved={onSaved}
        />
      ) : null}

      {deleting ? (
        <ConfirmDialog
          title="Delete this task?"
          message={'"' + deleting.title + '" will be removed. This cannot be undone.'}
          busy={isDeleteBusy}
          onConfirm={onConfirmDelete}
          onCancel={function () {
            setDeleting(null)
          }}
        />
      ) : null}
    </>
  )
}
