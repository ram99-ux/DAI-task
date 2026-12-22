import { NavLink, Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import NotificationBell from './NotificationBell'

function linkClass({ isActive }) {
  if (isActive) {
    return 'nav-link is-active'
  }
  return 'nav-link'
}

export default function Navbar() {
  const { user, isAdmin, signOut } = useAuth()

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          DAI Task Assigner
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={linkClass}>
            Dashboard
          </NavLink>
          <NavLink to="/tasks" className={linkClass}>
            Tasks
          </NavLink>
          {isAdmin ? (
            <NavLink to="/users" className={linkClass}>
              Team
            </NavLink>
          ) : null}
          <NavLink to="/profile" className={linkClass}>
            Profile
          </NavLink>
        </nav>

        <div className="row navbar-end">
          <NotificationBell />

          <span className="muted nav-user">
            {user.name}
            {isAdmin ? <span className="badge">admin</span> : null}
          </span>

          <button type="button" className="btn btn-ghost" onClick={signOut}>
            Sign out
          </button>
        </div>
      </div>
    </header>
  )
}
