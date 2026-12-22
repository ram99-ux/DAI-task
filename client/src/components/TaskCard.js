import { memo } from 'react'
import { STATUS_LABELS, PRIORITY_LABELS, formatDate, isOverdue } from '../utils/format'

const STATUS_MARKS = {
  todo: '\u25a2',
  in_progress: '\u25e7',
  done: '\u25a0'
}

function TaskCard({ task, canEdit, canDelete, onEdit, onDelete }) {
  const overdue = isOverdue(task)
  const done = task.status === 'done'

  let className = 'task-card'
  if (overdue) className += ' is-overdue'
  if (done) className += ' is-done'

  return (
    <article className={className}>
      <span className="task-mark" title={STATUS_LABELS[task.status]} aria-hidden="true">
        {STATUS_MARKS[task.status]}
      </span>

      <div className="task-body">
        <h3 className="task-title">{task.title}</h3>

        {task.description ? <p className="task-note">{task.description}</p> : null}

        <dl className="task-meta">
          <div>
            <dt>Status</dt>
            <dd>{STATUS_LABELS[task.status]}</dd>
          </div>
          <div>
            <dt>Assigned to</dt>
            <dd>{task.assignee ? task.assignee.name : 'Nobody'}</dd>
          </div>
          <div>
            <dt>Created by</dt>
            <dd>{task.createdBy ? task.createdBy.name : 'Unknown'}</dd>
          </div>
          <div>
            <dt>Due</dt>
            <dd>
              {task.dueDate ? formatDate(task.dueDate) : 'No date'}
              {overdue ? <span className="overdue-tag"> Overdue</span> : null}
            </dd>
          </div>
        </dl>
      </div>

      <div className="task-side">
        <span className={'badge badge-' + task.priority}>
          {PRIORITY_LABELS[task.priority]}
        </span>

        <div className="task-actions">
          {canEdit ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={function () {
                onEdit(task)
              }}
            >
              Edit
            </button>
          ) : null}

          {canDelete ? (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={function () {
                onDelete(task)
              }}
            >
              Delete
            </button>
          ) : null}
        </div>
      </div>
    </article>
  )
}

export default memo(TaskCard)
