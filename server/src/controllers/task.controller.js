import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess, buildPagination } from '../utils/response.js'
import * as taskService from '../services/task.service.js'

export const listTasks = asyncHandler(async function (req, res) {
  const { page, limit } = req.query
  const { tasks, total } = await taskService.listTasks(req.user, req.query)

  return sendSuccess(res, {
    data: tasks,
    pagination: buildPagination({ page: page, limit: limit, total: total })
  })
})

export const getStats = asyncHandler(async function (req, res) {
  const data = await taskService.getTaskStats(req.user)

  return sendSuccess(res, { data: data })
})

export const getTask = asyncHandler(async function (req, res) {
  const data = await taskService.getTaskById(req.user, req.params.id)

  return sendSuccess(res, { data: data })
})

export const createTask = asyncHandler(async function (req, res) {
  const data = await taskService.createTask(req.user, req.body)

  return sendSuccess(res, { status: 201, message: 'Task created', data: data })
})

export const updateTask = asyncHandler(async function (req, res) {
  const data = await taskService.updateTask(req.user, req.params.id, req.body)

  return sendSuccess(res, { message: 'Task updated', data: data })
})

export const deleteTask = asyncHandler(async function (req, res) {
  await taskService.deleteTask(req.user, req.params.id)

  return sendSuccess(res, { message: 'Task deleted' })
})
