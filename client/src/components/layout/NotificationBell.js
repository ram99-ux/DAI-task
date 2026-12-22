import { useState, useEffect, useCallback, useRef } from 'react'
import { listNotifications, markNotificationRead } from '../../api/notification.api'
import { formatDate } from '../../utils/format'

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const panelRef = useRef(null)

  const load = useCallback(function () {
    setIsLoading(true)
    setError('')

    return listNotifications()
      .then(function (data) {
        setNotifications(data.notifications)
        setUnreadCount(data.unreadCount)
      })
      .catch(function () {
        setError('Could not load notifications')
      })
      .finally(function () {
        setIsLoading(false)
      })
  }, [])

  useEffect(
    function () {
      load()
    },
    [load]
  )

  useEffect(
    function () {
      if (!isOpen) return

      function onClickOutside(event) {
        if (panelRef.current && !panelRef.current.contains(event.target)) {
          setIsOpen(false)
        }
      }

      document.addEventListener('mousedown', onClickOutside)

      return function () {
        document.removeEventListener('mousedown', onClickOutside)
      }
    },
    [isOpen]
  )

  function onToggle() {
    const next = !isOpen
    setIsOpen(next)

    if (next) {
      load()
    }
  }

  async function onRead(notification) {
    if (notification.isRead) return

    try {
      await markNotificationRead(notification.id)
      await load()
    } catch (requestError) {
      setError('Could not mark that as read')
    }
  }

  return (
    <div className="bell-wrap" ref={panelRef}>
      <button type="button" className="bell" onClick={onToggle} aria-label="Notifications">
        <svg
          className="bell-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 ? <span className="bell-count">{unreadCount}</span> : null}
      </button>

      {isOpen ? (
        <div className="bell-panel">
          <div className="bell-head">
            <strong>Notifications</strong>
            {unreadCount > 0 ? <span className="muted">{unreadCount} unread</span> : null}
          </div>

          {isLoading ? <p className="muted bell-empty">Loading...</p> : null}

          {!isLoading && error ? <p className="field-error bell-empty">{error}</p> : null}

          {!isLoading && !error && notifications.length === 0 ? (
            <p className="muted bell-empty">Nothing yet.</p>
          ) : null}

          {!isLoading && !error
            ? notifications.map(function (notification) {
                return (
                  <button
                    type="button"
                    key={notification.id}
                    className={notification.isRead ? 'bell-item' : 'bell-item is-unread'}
                    onClick={function () {
                      onRead(notification)
                    }}
                  >
                    <span className="bell-message">{notification.message}</span>
                    <span className="muted bell-date">{formatDate(notification.createdAt)}</span>
                  </button>
                )
              })
            : null}
        </div>
      ) : null}
    </div>
  )
}
