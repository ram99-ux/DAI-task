import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as notificationService from '../services/notification.service.js';

/** GET /api/notifications - list plus the unread count for the bell. */
export const listNotifications = asyncHandler(async (req, res) => {
  const { notifications, unreadCount } = await notificationService.listNotifications(req.user);
  return sendSuccess(res, { data: { notifications, unreadCount } });
});

/** PATCH /api/notifications/:id/read */
export const markAsRead = asyncHandler(async (req, res) => {
  const data = await notificationService.markAsRead(req.user, req.params.id);
  return sendSuccess(res, { message: 'Notification marked as read', data });
});
