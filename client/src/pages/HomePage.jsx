import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import Notice from '../components/Notice';

export default function HomePage() {
  const { user } = useAuth();
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  async function runRoleCheck() {
    setBusy(true);
    setResult(null);
    try {
      // Empty body on purpose: nothing can actually be created
      await api('/users', { method: 'POST', body: {} });
    } catch (err) {
      if (err.status === 403) {
        setResult({ tone: 'error', text: `Blocked by the server (403). ${err.message}` });
      } else if (err.status === 400) {
        setResult({
          tone: 'success',
          text: `Allowed through the role check (400). The server only rejected the empty form: ${err.message}`,
        });
      } else {
        setResult({ tone: 'error', text: `${err.status || ''} ${err.message}` });
      }
    } finally {
      setBusy(false);
    }
  }

  const firstName = user.name.split(' ')[0];

  return (
    <>
      <header className="page-head">
        <h1>Hello, {firstName}</h1>
        <p>
          {user.role === 'supervisor'
            ? 'You can see the whole queue, reassign any ticket and close tickets.'
            : 'You can work on tickets where you are the assignee or a collaborator.'}
        </p>
      </header>

      <section className="panel">
        <h2>Role check</h2>
        <p>
          This sends a supervisor-only request to the server. Agents are refused; supervisors
          get past the role check. It is temporary, so remove it once the queue exists.
        </p>

        {result && <Notice tone={result.tone}>{result.text}</Notice>}

        <button className="btn btn-primary" onClick={runRoleCheck} disabled={busy}>
          {busy ? 'Checking…' : 'Run role check'}
        </button>
      </section>
    </>
  );
}