export default function Field({ label, error, hint, children }) {
  return (
    <div className="field">
      <label className="field-label">{label}</label>
      {children}
      {error ? <p className="field-error">{error}</p> : null}
      {hint && !error ? <p className="field-hint">{hint}</p> : null}
    </div>
  )
}
