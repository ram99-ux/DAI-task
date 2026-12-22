import { Op, fn, col, literal, where as sqlWhere } from 'sequelize';
import { ApiError } from '../utils/ApiError.js';
import { User, Task, sequelize } from '../models/index.js';
import { createAssignmentNotification } from './notification.service.js';

const ASSIGNEE_FIELDS = ['id', 'name', 'email', 'role'];

const includeUsers = [
  { model: User, as: 'assignee', attributes: ASSIGNEE_FIELDS },
  { model: User, as: 'createdBy', attributes: ASSIGNEE_FIELDS },
];

const isAdmin = (user) => user.role === 'admin';

/**
 * Section 3.1, view rules. Admin sees every task; a member sees only tasks
 * assigned to them or created by them. Applied to the SQL query itself, so a
 * member can never page past their own rows.
 */
const visibilityScope = (user) =>
  isAdmin(user)
    ? {}
    : { [Op.or]: [{ assigneeId: user.id }, { createdById: user.id }] };

const todayIso = () => new Date().toISOString().slice(0, 10);

/** Past due date and not done (section 3.3 / 3.4). */
const overdueClause = () => ({
  dueDate: { [Op.ne]: null, [Op.lt]: todayIso() },
  status: { [Op.ne]: 'done' },
});

const assertDueDateNotInPast = (dueDate) => {
  if (!dueDate) return;
  if (dueDate < todayIso()) {
    throw ApiError.unprocessable('Validation failed', [
      { field: 'dueDate', message: 'Due date cannot be in the past' },
    ]);
  }
};

const loadTaskWithUsers = (id, options = {}) =>
  Task.findByPk(id, { include: includeUsers, ...options });

// ---------------------------------------------------------------------------
// List (section 3.3): server-side pagination, search, filters and sort
// ---------------------------------------------------------------------------

export const listTasks = async (user, query) => {
  const { page, limit, search, status, priority, sort, order } = query;

  const where = { ...visibilityScope(user) };
  if (status) where.status = status;
  if (priority) where.priority = priority;

  const conditions = [where];
  if (search) {
    // Parameterised by Sequelize; the value is never concatenated into SQL.
    conditions.push(sqlWhere(col('Task.title'), { [Op.like]: `%${search}%` }));
  }

  const { rows, count } = await Task.findAndCountAll({
    where: conditions.length > 1 ? { [Op.and]: conditions } : where,
    include: includeUsers,
    order: [
      [sort, order.toUpperCase()],
      ['id', 'DESC'],
    ],
    limit,
    offset: (page - 1) * limit,
    distinct: true,
  });

  return { tasks: rows, total: count };
};

// ---------------------------------------------------------------------------
// Read one
// ---------------------------------------------------------------------------

export const getTaskById = async (user, id) => {
  const task = await loadTaskWithUsers(id);
  if (!task) throw ApiError.notFound('Task not found');

  const canView =
    isAdmin(user) || task.assigneeId === user.id || task.createdById === user.id;
  if (!canView) throw ApiError.forbidden();

  return task;
};

// ---------------------------------------------------------------------------
// Create (section 3.1 / 3.2)
// ---------------------------------------------------------------------------

export const createTask = async (user, payload) => {
  assertDueDateNotInPast(payload.dueDate);

  // A member can only ever assign a task to themselves; an admin to anyone.
  const assigneeId = isAdmin(user) ? (payload.assigneeId ?? user.id) : user.id;

  if (isAdmin(user)) {
    const assignee = await User.findByPk(assigneeId);
    if (!assignee) {
      throw ApiError.unprocessable('Validation failed', [
        { field: 'assigneeId', message: 'Assignee does not exist' },
      ]);
    }
    if (!assignee.isVerified) {
      throw ApiError.unprocessable('Validation failed', [
        { field: 'assigneeId', message: 'Assignee has not verified their account' },
      ]);
    }
  }

  // Task and its notification must both succeed or both roll back.
  const taskId = await sequelize.transaction(async (transaction) => {
    const task = await Task.create(
      {
        title: payload.title,
        description: payload.description ?? null,
        status: payload.status ?? 'todo',
        priority: payload.priority ?? 'medium',
        dueDate: payload.dueDate ?? null,
        assigneeId,
        // Section 3.2: taken from the token, never from the request body.
        createdById: user.id,
      },
      { transaction },
    );

    if (assigneeId !== user.id) {
      await createAssignmentNotification(
        { assigneeId, task, actorName: user.name },
        { transaction },
      );
    }

    return task.id;
  });

  return loadTaskWithUsers(taskId);
};

// ---------------------------------------------------------------------------
// Update (section 3.1 update rules)
// ---------------------------------------------------------------------------

/**
 * Admin: any task, all fields.
 * Member, task they created: all fields.
 * Member, task merely assigned to them: status only.
 */
const resolveUpdatableFields = (user, task) => {
  if (isAdmin(user) || task.createdById === user.id) {
    return ['title', 'description', 'status', 'priority', 'dueDate', 'assigneeId'];
  }
  if (task.assigneeId === user.id) return ['status'];
  throw ApiError.forbidden();
};

export const updateTask = async (user, id, payload) => {
  const task = await Task.findByPk(id);
  if (!task) throw ApiError.notFound('Task not found');

  const allowed = resolveUpdatableFields(user, task);
  const attempted = Object.keys(payload);
  const rejected = attempted.filter((field) => !allowed.includes(field));

  if (rejected.length > 0) {
    throw ApiError.forbidden(
      `You may only update: ${allowed.join(', ')}. Not permitted: ${rejected.join(', ')}.`,
    );
  }
  if (attempted.length === 0) {
    throw ApiError.badRequest('No updatable fields were provided');
  }

  // Only an admin can hand a task to somebody else.
  if (payload.assigneeId !== undefined && payload.assigneeId !== task.assigneeId) {
    if (!isAdmin(user)) throw ApiError.forbidden('Only an admin can reassign a task');
    const assignee = await User.findByPk(payload.assigneeId);
    if (!assignee) {
      throw ApiError.unprocessable('Validation failed', [
        { field: 'assigneeId', message: 'Assignee does not exist' },
      ]);
    }
  }

  const previousAssigneeId = task.assigneeId;

  await sequelize.transaction(async (transaction) => {
    for (const field of attempted) task[field] = payload[field];
    await task.save({ transaction });

    const reassigned =
      payload.assigneeId !== undefined &&
      payload.assigneeId !== previousAssigneeId &&
      payload.assigneeId !== user.id;

    if (reassigned) {
      await createAssignmentNotification(
        { assigneeId: task.assigneeId, task, actorName: user.name },
        { transaction },
      );
    }
  });

  return loadTaskWithUsers(task.id);
};

// ---------------------------------------------------------------------------
// Delete (section 3.1: admin any, member only tasks they created)
// ---------------------------------------------------------------------------

export const deleteTask = async (user, id) => {
  const task = await Task.findByPk(id);
  if (!task) throw ApiError.notFound('Task not found');

  if (!isAdmin(user) && task.createdById !== user.id) {
    throw ApiError.forbidden('You can only delete tasks you created');
  }

  await task.destroy();
};

// ---------------------------------------------------------------------------
// Dashboard stats (section 3.4 / 4.2: computed in the database)
// ---------------------------------------------------------------------------

export const getTaskStats = async (user) => {
  const scope = visibilityScope(user);

  // GROUP BY status, in MySQL - not by loading tasks into Node.
  const grouped = await Task.findAll({
    where: scope,
    attributes: ['status', [fn('COUNT', col('id')), 'count']],
    group: ['status'],
    raw: true,
  });

  const byStatus = { todo: 0, in_progress: 0, done: 0 };
  let total = 0;
  for (const row of grouped) {
    const count = Number(row.count);
    byStatus[row.status] = count;
    total += count;
  }

  const overdue = await Task.count({
    where: { [Op.and]: [scope, overdueClause()] },
  });

  return { total, byStatus, overdue };
};
