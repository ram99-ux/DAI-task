export default function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="state">
      <div className="spinner" />
      {label}
    </div>
  )
}
