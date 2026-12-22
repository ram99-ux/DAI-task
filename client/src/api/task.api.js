import { api } from './client'

export function listTasks(params) {
  return api.get('/tasks', { params: params }).then(function (response) {
    return response.data
  })
}

export function getTask(id) {
  return api.get('/tasks/' + id).then(function (response) {
    return response.data.data
  })
}

export function createTask(payload) {
  return api.post('/tasks', payload).then(function (response) {
    return response.data.data
  })
}

export function updateTask(id, payload) {
  return api.patch('/tasks/' + id, payload).then(function (response) {
    return response.data.data
  })
}

export function deleteTask(id) {
  return api.delete('/tasks/' + id).then(function (response) {
    return response.data
  })
}

export function getTaskStats() {
  return api.get('/tasks/stats').then(function (response) {
    return response.data.data
  })
}
