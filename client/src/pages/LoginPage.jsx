import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Notice from '../components/Notice';

const DEMO = [
  { label: 'Supervisor', email: 'supervisor@example.com' },
  { label: 'Agent', email: 'asha@example.com' },
];
const DEMO_PASSWORD = 'Password123';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <section className="login-art">
        <div>
          <h1>One queue for every customer request.</h1>
          <p>
            Pick up a ticket, reply, and move it along. Supervisors see everything;
            the response clock shows what needs attention first.
          </p>
        </div>

        <div className="stub" aria-hidden="true">
          <div className="stub-top">
            <div className="stub-id">Ticket #1042</div>
            <div className="stub-subject">Refund not received after cancellation</div>
            <div className="stub-tags">
              <span className="chip hot">High</span>
              <span className="chip">Open</span>
              <span className="chip">Billing</span>
            </div>
          </div>
          <div className="stub-tear" />
          <div className="stub-bottom">
            <div className="meter-label">
              <span>Response time</span>
              <span>1h 15m left</span>
            </div>
            <div className="meter"><div className="meter-fill" /></div>
          </div>
        </div>
      </section>

      <section className="login-form-wrap">
        <form className="login-form" onSubmit={handleSubmit}>
          <h2>Log in</h2>
          <p className="lede">Use your work email and password.</p>

          {error && <Notice tone="error">{error}</Notice>}

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
            {busy ? 'Logging in…' : 'Log in'}
          </button>

          <div className="demo">
            <p>Demo accounts. These fill in the form for you.</p>
            <div className="demo-buttons">
              {DEMO.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  className="btn btn-quiet"
                  onClick={() => {
                    setEmail(d.email);
                    setPassword(DEMO_PASSWORD);
                  }}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}