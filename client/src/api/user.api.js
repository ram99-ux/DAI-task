import { api } from './client'

export function getMe() {
  return api.get('/users/me').then(function (response) {
    return response.data.data
  })
}

export function updateMe(payload) {
  return api.patch('/users/me', payload).then(function (response) {
    return response.data.data
  })
}

export function changePassword(payload) {
  return api.patch('/users/me/password', payload).then(function (response) {
    return response.data
  })
}

export function listUsers() {
  return api.get('/users').then(function (response) {
    return response.data.data
  })
}
