import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="state">
      <p className="state-title">Page not found</p>
      <p>That page does not exist.</p>
      <p style={{ marginTop: 'var(--space-4)' }}>
        <Link to="/">Back to the dashboard</Link>
      </p>
    </div>
  )
}
