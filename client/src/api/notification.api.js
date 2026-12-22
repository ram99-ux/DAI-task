import { api } from './client'

export function listNotifications() {
  return api.get('/notifications').then(function (response) {
    return response.data.data
  })
}

export function markNotificationRead(id) {
  return api.patch('/notifications/' + id + '/read').then(function (response) {
    return response.data.data
  })
}
