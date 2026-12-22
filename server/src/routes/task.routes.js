import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { validate } from '../middlewares/validate.js';
import * as taskController from '../controllers/task.controller.js';
import {
  listTasksSchema,
  createTaskSchema,
  updateTaskSchema,
  idParamSchema,
} from '../validators/task.validator.js';

export const taskRouter = Router();

taskRouter.use(authenticate);

// Declared before /:id so "stats" is not read as an id.
taskRouter.get('/stats', taskController.getStats);

taskRouter.get('/', validate(listTasksSchema), taskController.listTasks);
taskRouter.post('/', validate(createTaskSchema), taskController.createTask);
taskRouter.get('/:id', validate(idParamSchema), taskController.getTask);
taskRouter.patch('/:id', validate(updateTaskSchema), taskController.updateTask);
taskRouter.delete('/:id', validate(idParamSchema), taskController.deleteTask);
