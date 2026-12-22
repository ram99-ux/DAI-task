import { useState, useEffect, useCallback } from 'react'
import { listTasks } from '../api/task.api'
import { getErrorMessage } from '../utils/errors'

export function useTasks(params) {
  const [tasks, setTasks] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadCount, setReloadCount] = useState(0)

  const reload = useCallback(function () {
    setReloadCount(function (current) {
      return current + 1
    })
  }, [])

  const { page, search, status, priority, sort, order } = params

  useEffect(
    function () {
      let active = true

      setIsLoading(true)
      setError('')

      const query = { page: page, limit: 10, sort: sort, order: order }
      if (search) query.search = search
      if (status) query.status = status
      if (priority) query.priority = priority

      listTasks(query)
        .then(function (response) {
          if (!active) return
          setTasks(response.data)
          setPagination(response.pagination)
        })
        .catch(function (requestError) {
          if (!active) return
          setError(getErrorMessage(requestError, 'Could not load tasks'))
          setTasks([])
        })
        .finally(function () {
          if (!active) return
          setIsLoading(false)
        })

      return function () {
        active = false
      }
    },
    [page, search, status, priority, sort, order, reloadCount]
  )

  return { tasks: tasks, pagination: pagination, isLoading: isLoading, error: error, reload: reload }
}
