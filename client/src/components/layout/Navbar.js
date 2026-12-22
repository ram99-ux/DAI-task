import { NavLink, Link } from 'react-router-dom'

function linkClass({ isActive }) {
  if (isActive) {
    return 'nav-link is-active'
  }
  return 'nav-link'
}

export default function Navbar() {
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

        <Link to="/login" className="nav-link">
          Sign in
        </Link>
      </div>
    </header>
  )
}
