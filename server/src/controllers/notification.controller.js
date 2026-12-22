import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/response.js'
import * as notificationService from '../services/notification.service.js'

export const listNotifications = asyncHandler(async function (req, res) {
  const { notifications, unreadCount } = await notificationService.listNotifications(req.user)

  return sendSuccess(res, {
    data: { notifications: notifications, unreadCount: unreadCount }
  })
})

export const markAsRead = asyncHandler(async function (req, res) {
  const data = await notificationService.markAsRead(req.user, req.params.id)

  return sendSuccess(res, { message: 'Notification marked as read', data: data })
})
