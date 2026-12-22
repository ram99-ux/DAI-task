import { z } from 'zod';
import { TASK_STATUS, TASK_PRIORITY } from '../models/Task.js';

const status = z.enum(TASK_STATUS);
const priority = z.enum(TASK_PRIORITY);

const dueDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be in YYYY-MM-DD format')
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Due date is not a real date');

const id = z.coerce.number().int().positive('Invalid id');

export const idParamSchema = {
  params: z.object({ id }),
};

/** Section 3.3: page, limit, search, status, priority, sort. */
export const listTasksSchema = {
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      search: z.string().trim().max(100).optional(),
      status: status.optional(),
      priority: priority.optional(),
      sort: z.enum(['dueDate', 'createdAt']).default('createdAt'),
      order: z.enum(['asc', 'desc']).default('desc'),
    })
    .strict(),
};

/**
 * .strict() rejects any unknown key, which is what guarantees a client cannot
 * smuggle createdById (section 3.2) through the request body.
 */
export const createTaskSchema = {
  body: z
    .object({
      title: z
        .string()
        .trim()
        .min(3, 'Title must be at least 3 characters')
        .max(100, 'Title must be at most 100 characters'),
      description: z
        .string()
        .trim()
        .max(1000, 'Description must be at most 1000 characters')
        .optional(),
      status: status.optional(),
      priority: priority.optional(),
      dueDate: dueDate.optional(),
      assigneeId: id.optional(),
    })
    .strict(),
};

export const updateTaskSchema = {
  params: z.object({ id }),
  body: z
    .object({
      title: z.string().trim().min(3).max(100).optional(),
      description: z.string().trim().max(1000).optional(),
      status: status.optional(),
      priority: priority.optional(),
      dueDate: dueDate.nullable().optional(),
      assigneeId: id.optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, 'Provide at least one field to update'),
};
