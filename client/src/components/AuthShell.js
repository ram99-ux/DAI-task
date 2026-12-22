import { Link } from 'react-router-dom'

export default function AuthShell({ lede, steps, current, children }) {
  return (
    <div className="auth-screen">
      <aside className="auth-aside">
        <Link to="/login" className="auth-brand">
          DAI Task Assigner
        </Link>

        {lede ? <p className="auth-lede">{lede}</p> : null}

        <ol className="auth-steps">
          {steps.map(function (step, index) {
            const number = index + 1
            let className = 'auth-step'

            if (number === current) {
              className = 'auth-step is-current'
            } else if (number < current) {
              className = 'auth-step is-done'
            }

            return (
              <li key={step} className={className}>
                <span className="auth-step-mark">{number < current ? '\u2713' : number}</span>
                <span>{step}</span>
              </li>
            )
          })}
        </ol>
      </aside>

      <main className="auth-main">
        <div className="auth-card">{children}</div>
      </main>
    </div>
  )
}
