import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { validate } from '../middlewares/validate.js';
import * as notificationController from '../controllers/notification.controller.js';
import { notificationIdParamSchema } from '../validators/notification.validator.js';

export const notificationRouter = Router();

notificationRouter.use(authenticate);

notificationRouter.get('/', notificationController.listNotifications);
notificationRouter.patch(
  '/:id/read',
  validate(notificationIdParamSchema),
  notificationController.markAsRead,
);
