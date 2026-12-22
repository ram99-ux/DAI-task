import { NavLink, Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

function linkClass({ isActive }) {
  if (isActive) {
    return 'nav-link is-active'
  }
  return 'nav-link'
}

export default function Navbar() {
  const { user, signOut } = useAuth()

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          TaskFlow
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={linkClass}>
            Dashboard
          </NavLink>
          <NavLink to="/tasks" className={linkClass}>
            Tasks
          </NavLink>
        </nav>

        <div className="row">
          {user ? (
            <span className="muted">
              {user.name}
              {user.role === 'admin' ? <span className="badge">admin</span> : null}
            </span>
          ) : null}

          <button type="button" className="btn btn-ghost" onClick={signOut}>
            Sign out
          </button>
        </div>
      </div>
    </header>
  )
}
