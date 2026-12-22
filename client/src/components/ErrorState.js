export default function ErrorState({ message = 'Something went wrong', onRetry }) {
  return (
    <div className="state">
      <h3 className="state-title">Could not load this</h3>
      <p className="muted">{message}</p>
      {onRetry ? (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </div>
  )
}
