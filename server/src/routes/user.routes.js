import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import * as userController from '../controllers/user.controller.js';
import { updateProfileSchema, changePasswordSchema } from '../validators/user.validator.js';

export const userRouter = Router();

userRouter.use(authenticate);

userRouter.get('/me', userController.getMe);
userRouter.patch('/me', validate(updateProfileSchema), userController.updateMe);
userRouter.patch(
  '/me/password',
  validate(changePasswordSchema),
  userController.changePassword,
);

// Section 3.1: viewing the user list is admin only.
userRouter.get('/', authorize('admin'), userController.listUsers);
