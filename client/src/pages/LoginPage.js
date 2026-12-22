export default function LoginPage() {
  return (
    <div className="auth-screen">
      <div className="card auth-card">
        <div className="card-body">
          <h2>Sign in to TaskFlow</h2>
          <p className="page-subtitle">Email, password and captcha, then a code by email.</p>

          <div className="alert alert-info" style={{ marginTop: 'var(--space-5)' }}>
            The sign-in form arrives with the auth branch.
          </div>
        </div>
      </div>
    </div>
  )
}
