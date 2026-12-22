import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { getTaskStats } from '../api/task.api'
import { getErrorMessage } from '../utils/errors'
import { useAuth } from '../hooks/useAuth'
import PageLoader from '../components/PageLoader'
import ErrorState from '../components/ErrorState'

export default function DashboardPage() {
  const { user, isAdmin } = useAuth()
  const [stats, setStats] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadCount, setReloadCount] = useState(0)

  const reload = useCallback(function () {
    setReloadCount(function (current) {
      return current + 1
    })
  }, [])

  useEffect(
    function () {
      let active = true

      setIsLoading(true)
      setError('')

      getTaskStats()
        .then(function (data) {
          if (!active) return
          setStats(data)
        })
        .catch(function (requestError) {
          if (!active) return
          setError(getErrorMessage(requestError, 'Could not load your stats'))
        })
        .finally(function () {
          if (!active) return
          setIsLoading(false)
        })

      return function () {
        active = false
      }
    },
    [reloadCount]
  )

  const cards = stats
    ? [
        { label: 'All tasks', value: stats.total, tone: 'total', to: '/tasks' },
        { label: 'To do', value: stats.byStatus.todo, tone: 'todo', to: '/tasks?status=todo' },
        {
          label: 'In progress',
          value: stats.byStatus.in_progress,
          tone: 'in_progress',
          to: '/tasks?status=in_progress'
        },
        { label: 'Done', value: stats.byStatus.done, tone: 'done', to: '/tasks?status=done' },
        { label: 'Overdue', value: stats.overdue, tone: 'overdue', to: '/tasks' }
      ]
    : []

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Hello, {user.name}</h1>
          <p className="page-subtitle">
            {isAdmin ? 'Counts across every task.' : 'Counts for your own tasks.'}
          </p>
        </div>
      </div>

      {isLoading ? <PageLoader label="Loading your stats..." /> : null}

      {!isLoading && error ? <ErrorState message={error} onRetry={reload} /> : null}

      {!isLoading && !error && stats ? (
        <div className="stat-grid">
          {cards.map(function (card) {
            return (
              <Link key={card.label} to={card.to} className={'stat-card stat-' + card.tone}>
                <span className="stat-value">{card.value}</span>
                <span className="stat-label">{card.label}</span>
              </Link>
            )
          })}
        </div>
      ) : null}
    </>
  )
}
