import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, buildPagination } from '../utils/response.js';
import * as taskService from '../services/task.service.js';

/** GET /api/tasks - page, limit, search, status, priority, sort, order. */
export const listTasks = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const { tasks, total } = await taskService.listTasks(req.user, req.query);

  return sendSuccess(res, {
    data: tasks,
    pagination: buildPagination({ page, limit, total }),
  });
});

/** GET /api/tasks/stats - dashboard counts, aggregated in MySQL. */
export const getStats = asyncHandler(async (req, res) => {
  const data = await taskService.getTaskStats(req.user);
  return sendSuccess(res, { data });
});

/** GET /api/tasks/:id */
export const getTask = asyncHandler(async (req, res) => {
  const data = await taskService.getTaskById(req.user, req.params.id);
  return sendSuccess(res, { data });
});

/** POST /api/tasks */
export const createTask = asyncHandler(async (req, res) => {
  const data = await taskService.createTask(req.user, req.body);
  return sendSuccess(res, { status: 201, message: 'Task created', data });
});

/** PATCH /api/tasks/:id - role rules applied in the service. */
export const updateTask = asyncHandler(async (req, res) => {
  const data = await taskService.updateTask(req.user, req.params.id, req.body);
  return sendSuccess(res, { message: 'Task updated', data });
});

/** DELETE /api/tasks/:id */
export const deleteTask = asyncHandler(async (req, res) => {
  await taskService.deleteTask(req.user, req.params.id);
  return sendSuccess(res, { message: 'Task deleted' });
});
