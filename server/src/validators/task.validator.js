import { z } from 'zod'

const status = z.enum(['todo', 'in_progress', 'done'])
const priority = z.enum(['low', 'medium', 'high'])

const id = z.coerce.number().int().positive('Invalid id')

const dueDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be in YYYY-MM-DD format')
  .refine(function (value) {
    return !Number.isNaN(Date.parse(value))
  }, 'Due date is not a real date')

const title = z
  .string()
  .trim()
  .min(3, 'Title must be at least 3 characters')
  .max(100, 'Title must be at most 100 characters')

const description = z
  .string()
  .trim()
  .max(1000, 'Description must be at most 1000 characters')

export const idParamSchema = {
  params: z.object({ id: id })
}

export const listTasksSchema = {
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      search: z.string().trim().max(100).optional(),
      status: status.optional(),
      priority: priority.optional(),
      sort: z.enum(['dueDate', 'createdAt']).default('createdAt'),
      order: z.enum(['asc', 'desc']).default('desc')
    })
    .strict()
}

export const createTaskSchema = {
  body: z
    .object({
      title: title,
      description: description.optional(),
      status: status.optional(),
      priority: priority.optional(),
      dueDate: dueDate.optional(),
      assigneeId: id.optional()
    })
    .strict()
}

export const updateTaskSchema = {
  params: z.object({ id: id }),
  body: z
    .object({
      title: title.optional(),
      description: description.optional(),
      status: status.optional(),
      priority: priority.optional(),
      dueDate: dueDate.nullable().optional(),
      assigneeId: id.optional()
    })
    .strict()
    .refine(function (data) {
      return Object.keys(data).length > 0
    }, 'Provide at least one field to update')
}
