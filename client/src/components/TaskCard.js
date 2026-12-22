import { memo } from 'react'
import { STATUS_LABELS, PRIORITY_LABELS, formatDate, isOverdue } from '../utils/format'

function TaskCard({ task, canEdit, canDelete, onEdit, onDelete }) {
  const overdue = isOverdue(task)

  return (
    <article className={overdue ? 'card task-card is-overdue' : 'card task-card'}>
      <div className="card-body">
        <div className="task-top">
          <h3 className="task-title">{task.title}</h3>

          <div className="row">
            <span className={'badge badge-' + task.status}>{STATUS_LABELS[task.status]}</span>
            <span className={'badge badge-' + task.priority}>{PRIORITY_LABELS[task.priority]}</span>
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
              {overdue ? <span className="overdue-tag">Overdue</span> : null}
            </dd>
          </div>
        </dl>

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
              className="btn btn-danger"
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
