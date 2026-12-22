export default function Pagination({ page, totalPages, total, onChange }) {
  if (totalPages <= 1) return null

  return (
    <div className="pagination">
      <button
        type="button"
        className="btn btn-secondary"
        disabled={page <= 1}
        onClick={function () {
          onChange(page - 1)
        }}
      >
        Previous
      </button>

      <span className="muted">
        Page {page} of {totalPages}, {total} tasks in all
      </span>

      <button
        type="button"
        className="btn btn-secondary"
        disabled={page >= totalPages}
        onClick={function () {
          onChange(page + 1)
        }}
      >
        Next
      </button>
    </div>
  )
}
