import { Link } from 'react-router-dom'

export default function ForbiddenPage() {
  return (
    <div className="state">
      <h2 className="state-title">Admins only</h2>
      <p className="muted">This page needs an admin account.</p>
      <Link to="/" className="btn btn-secondary">
        Back to dashboard
      </Link>
    </div>
  )
}
