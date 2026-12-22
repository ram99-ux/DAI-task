import { Op, fn, col } from 'sequelize'
import { ApiError } from '../utils/ApiError.js'
import { User, Task, sequelize } from '../models/index.js'
import { createAssignmentNotification } from './notification.service.js'

const USER_FIELDS = ['id', 'name', 'email', 'role']

const includeUsers = [
  { model: User, as: 'assignee', attributes: USER_FIELDS },
  { model: User, as: 'createdBy', attributes: USER_FIELDS }
]

function isAdmin(user) {
  return user.role === 'admin'
}

function visibilityScope(user) {
  if (isAdmin(user)) return {}

  return {
    [Op.or]: [{ assigneeId: user.id }, { createdById: user.id }]
  }
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function checkDueDateNotInPast(dueDate) {
  if (!dueDate) return

  if (dueDate < today()) {
    throw ApiError.unprocessable('Validation failed', [
      { field: 'dueDate', message: 'Due date cannot be in the past' }
    ])
  }
}

async function findAssignee(assigneeId) {
  const assignee = await User.findByPk(assigneeId)

  if (!assignee) {
    throw ApiError.unprocessable('Validation failed', [
      { field: 'assigneeId', message: 'Assignee does not exist' }
    ])
  }
  if (!assignee.isVerified) {
    throw ApiError.unprocessable('Validation failed', [
      { field: 'assigneeId', message: 'Assignee has not verified their account' }
    ])
  }

  return assignee
}

function loadTaskWithUsers(id) {
  return Task.findByPk(id, { include: includeUsers })
}

export async function listTasks(user, query) {
  const { page, limit, search, status, priority, sort, order } = query

  const where = visibilityScope(user)
  if (status) where.status = status
  if (priority) where.priority = priority
  if (search) where.title = { [Op.like]: '%' + search + '%' }

  const result = await Task.findAndCountAll({
    where: where,
    include: includeUsers,
    order: [
      [sort, order.toUpperCase()],
      ['id', 'DESC']
    ],
    limit: limit,
    offset: (page - 1) * limit,
    distinct: true
  })

  return { tasks: result.rows, total: result.count }
}

export async function getTaskById(user, id) {
  const task = await loadTaskWithUsers(id)

  if (!task) {
    throw ApiError.notFound('Task not found')
  }

  const canView =
    isAdmin(user) || task.assigneeId === user.id || task.createdById === user.id

  if (!canView) {
    throw ApiError.forbidden()
  }

  return task
}

export async function createTask(user, payload) {
  checkDueDateNotInPast(payload.dueDate)

  let assigneeId = user.id

  if (isAdmin(user) && payload.assigneeId) {
    assigneeId = payload.assigneeId
    await findAssignee(assigneeId)
  }

  const newTask = {
    title: payload.title,
    description: payload.description || null,
    status: payload.status || 'todo',
    priority: payload.priority || 'medium',
    dueDate: payload.dueDate || null,
    assigneeId: assigneeId,
    createdById: user.id
  }

  const taskId = await sequelize.transaction(async function (transaction) {
    const task = await Task.create(newTask, { transaction: transaction })

    if (assigneeId !== user.id) {
      await createAssignmentNotification(
        { assigneeId: assigneeId, task: task, actorName: user.name },
        { transaction: transaction }
      )
    }

    return task.id
  })

  return loadTaskWithUsers(taskId)
}

function getUpdatableFields(user, task) {
  if (isAdmin(user) || task.createdById === user.id) {
    return ['title', 'description', 'status', 'priority', 'dueDate', 'assigneeId']
  }
  if (task.assigneeId === user.id) {
    return ['status']
  }

  throw ApiError.forbidden()
}

export async function updateTask(user, id, payload) {
  const task = await Task.findByPk(id)

  if (!task) {
    throw ApiError.notFound('Task not found')
  }

  const allowed = getUpdatableFields(user, task)
  const attempted = Object.keys(payload)

  const rejected = attempted.filter(function (field) {
    return !allowed.includes(field)
  })

  if (rejected.length > 0) {
    throw ApiError.forbidden(
      'You may only update: ' + allowed.join(', ') + '. Not permitted: ' + rejected.join(', ') + '.'
    )
  }
  if (attempted.length === 0) {
    throw ApiError.badRequest('No updatable fields were provided')
  }

  const previousAssigneeId = task.assigneeId
  const isReassigning =
    payload.assigneeId !== undefined && payload.assigneeId !== previousAssigneeId

  if (isReassigning) {
    if (!isAdmin(user)) {
      throw ApiError.forbidden('Only an admin can reassign a task')
    }
    await findAssignee(payload.assigneeId)
  }

  await sequelize.transaction(async function (transaction) {
    for (const field of attempted) {
      task[field] = payload[field]
    }
    await task.save({ transaction: transaction })

    if (isReassigning && task.assigneeId !== user.id) {
      await createAssignmentNotification(
        { assigneeId: task.assigneeId, task: task, actorName: user.name },
        { transaction: transaction }
      )
    }
  })

  return loadTaskWithUsers(task.id)
}

export async function deleteTask(user, id) {
  const task = await Task.findByPk(id)

  if (!task) {
    throw ApiError.notFound('Task not found')
  }
  if (!isAdmin(user) && task.createdById !== user.id) {
    throw ApiError.forbidden('You can only delete tasks you created')
  }

  await task.destroy()
}

export async function getTaskStats(user) {
  const scope = visibilityScope(user)

  const grouped = await Task.findAll({
    where: scope,
    attributes: ['status', [fn('COUNT', col('id')), 'count']],
    group: ['status'],
    raw: true
  })

  const byStatus = { todo: 0, in_progress: 0, done: 0 }
  let total = 0

  for (const row of grouped) {
    const count = Number(row.count)
    byStatus[row.status] = count
    total = total + count
  }

  const overdue = await Task.count({
    where: {
      [Op.and]: [
        scope,
        {
          dueDate: { [Op.ne]: null, [Op.lt]: today() },
          status: { [Op.ne]: 'done' }
        }
      ]
    }
  })

  return { total: total, byStatus: byStatus, overdue: overdue }
}
