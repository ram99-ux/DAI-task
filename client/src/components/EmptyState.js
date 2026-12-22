export default function EmptyState({ title = 'Nothing here', message, action }) {
  return (
    <div className="state">
      <h3 className="state-title">{title}</h3>
      {message ? <p className="muted">{message}</p> : null}
      {action}
    </div>
  )
}
