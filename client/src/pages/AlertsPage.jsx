import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAlertCount } from '../context/AlertCountContext';
import { getAlerts, acknowledgeAlert } from '../api/alerts';
import { PriorityBadge, SlaBadge } from '../components/Badges';
import Notice from '../components/Notice';

export default function AlertsPage() {
  const { user } = useAuth();
  const { refresh } = useAlertCount();
  const isSupervisor = user.role === 'supervisor';

  const [alerts, setAlerts] = useState(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    getAlerts()
      .then((result) => {
        if (!ignore) setAlerts(result.alerts);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      });
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  async function handleAcknowledge(ticketId) {
    setBusyId(ticketId);
    setError('');
    try {
      await acknowledgeAlert(ticketId);
      setReloadKey(reloadKey + 1); // reload the list
      refresh(); // and the number in the navigation
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <header className="mb-6">
        <h1>Alerts</h1>
        <p className="mt-1 max-w-prose text-muted">
          Tickets that have used 80% or more of their target response time, most urgent first.
          Acknowledging an alert clears it. If the ticket is reopened and breaches again, it returns.
        </p>
      </header>

      {error && <Notice tone="error">{error}</Notice>}

      {alerts === null && !error && <p className="text-muted">Loading...</p>}

      {alerts !== null && alerts.length === 0 && (
        <div className="panel text-center text-muted">No active alerts. Nothing is close to its target.</div>
      )}

      {alerts !== null && alerts.length > 0 && (
        <ul className="grid gap-3">
          {alerts.map((ticket) => {
            const canAcknowledge = isSupervisor || ticket.primary_assignee_id === user.id;

            return (
              <li
                key={ticket.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-surface px-5 py-4"
              >
                <div className="min-w-0">
                  <div className="text-sm text-muted">Ticket #{ticket.id}</div>
                  <Link className="font-semibold text-ink hover:underline" to={'/tickets/' + ticket.id}>
                    {ticket.subject}
                  </Link>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
                    <PriorityBadge priority={ticket.priority} />
                    <span>{ticket.assignee_name || 'Unassigned'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <SlaBadge sla={ticket.sla} />
                  {canAcknowledge ? (
                    <button
                      className="btn btn-quiet btn-sm"
                      disabled={busyId === ticket.id}
                      onClick={() => handleAcknowledge(ticket.id)}
                    >
                      {busyId === ticket.id ? 'Saving…' : 'Acknowledge'}
                    </button>
                  ) : (
                    <span className="text-sm text-muted">Only the assignee can acknowledge</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}