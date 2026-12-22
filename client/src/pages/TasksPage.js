export default function TasksPage() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Tasks</h1>
          <p className="page-subtitle">Search, filter and track progress.</p>
        </div>
        <button type="button" className="btn" disabled>
          New task
        </button>
      </div>

      <div className="card">
        <div className="card-body">
          <p className="muted">The task list arrives with the tasks branch.</p>
        </div>
      </div>
    </>
  )
}
