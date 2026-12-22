import { useState, useEffect, useCallback } from 'react'
import { listUsers } from '../api/user.api'
import { getErrorMessage } from '../utils/errors'
import { formatDate } from '../utils/format'
import PageLoader from '../components/PageLoader'
import EmptyState from '../components/EmptyState'
import ErrorState from '../components/ErrorState'

export default function UsersPage() {
  const [users, setUsers] = useState([])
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

      listUsers()
        .then(function (data) {
          if (!active) return
          setUsers(data)
        })
        .catch(function (requestError) {
          if (!active) return
          setError(getErrorMessage(requestError, 'Could not load the team'))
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

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Team</h1>
          <p className="page-subtitle">Verified accounts you can assign tasks to.</p>
        </div>
      </div>

      {isLoading ? <PageLoader label="Loading the team..." /> : null}

      {!isLoading && error ? <ErrorState message={error} onRetry={reload} /> : null}

      {!isLoading && !error && users.length === 0 ? (
        <EmptyState title="No users found" message="Nobody has verified an account yet." />
      ) : null}

      {!isLoading && !error && users.length > 0 ? (
        <div className="card">
          <div className="card-body">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map(function (user) {
                  return (
                    <tr key={user.id}>
                      <td>{user.name}</td>
                      <td>{user.email}</td>
                      <td>
                        <span className="badge">{user.role}</span>
                      </td>
                      <td>{formatDate(user.createdAt)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </>
  )
}
