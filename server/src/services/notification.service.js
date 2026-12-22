import { ApiError } from '../utils/ApiError.js'
import { Notification } from '../models/index.js'

export function createAssignmentNotification(data, options = {}) {
  const { assigneeId, task, actorName } = data

  return Notification.create(
    {
      userId: assigneeId,
      taskId: task.id,
      message: actorName + ' assigned you the task "' + task.title + '"'
    },
    options
  )
}

export async function listNotifications(user) {
  const notifications = await Notification.findAll({
    where: { userId: user.id },
    order: [['createdAt', 'DESC']],
    limit: 50
  })

  const unreadCount = await Notification.count({
    where: { userId: user.id, isRead: false }
  })

  return { notifications: notifications, unreadCount: unreadCount }
}

export async function markAsRead(user, notificationId) {
  const notification = await Notification.findByPk(notificationId)

  if (!notification) {
    throw ApiError.notFound('Notification not found')
  }
  if (notification.userId !== user.id) {
    throw ApiError.forbidden()
  }

  if (!notification.isRead) {
    notification.isRead = true
    await notification.save()
  }

  return notification
}
