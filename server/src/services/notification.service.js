import { ApiError } from '../utils/ApiError.js';
import { Notification } from '../models/index.js';

/**
 * Section 3.5: a notification row is written when a task is assigned to a user.
 * Called inside the task transaction so the task and its notification either
 * both land or neither does.
 */
export const createAssignmentNotification = (
  { assigneeId, task, actorName },
  options = {},
) =>
  Notification.create(
    {
      userId: assigneeId,
      taskId: task.id,
      message: `${actorName} assigned you the task "${task.title}"`,
    },
    options,
  );

export const listNotifications = async (user) => {
  const notifications = await Notification.findAll({
    where: { userId: user.id },
    order: [['createdAt', 'DESC']],
    limit: 50,
  });

  const unreadCount = await Notification.count({
    where: { userId: user.id, isRead: false },
  });

  return { notifications, unreadCount };
};

export const markAsRead = async (user, notificationId) => {
  const notification = await Notification.findByPk(notificationId);
  if (!notification) throw ApiError.notFound('Notification not found');

  // A notification can only ever be read by its owner.
  if (notification.userId !== user.id) throw ApiError.forbidden();

  if (!notification.isRead) {
    notification.isRead = true;
    await notification.save();
  }
  return notification;
};
