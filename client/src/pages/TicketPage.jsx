import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getUsers } from '../api/users';
import {
  getTicket,
  changeTicketStatus,
  addReply,
  logCustomerReply,
  addCollaborator,
  reassignTicket,
  archiveTicket,
  restoreTicket,
} from '../api/tickets';
import { StatusBadge, PriorityBadge, SlaBadge } from '../components/Badges';
import Timeline from '../components/Timeline';
import ReplyBox from '../components/ReplyBox';
import Notice from '../components/Notice';
import { CATEGORY_LABELS, STATUS_LABELS, formatDateTime, formatDuration } from '../utils/format';

// The label on a status button depends on where the ticket is coming from
function statusActionLabel(from, to) {
  if (to === 'open' && (from === 'resolved' || from === 'closed')) return 'Reopen';
  if (to === 'open') return 'Start work';
  if (to === 'pending') return 'Wait for customer';
  if (to === 'resolved') return 'Resolve';
  if (to === 'closed') return 'Close ticket';
  return STATUS_LABELS[to];
}

function Row({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-2 last:border-b-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

export default function TicketPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const isSupervisor = user.role === 'supervisor';

  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [agents, setAgents] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [newAssignee, setNewAssignee] = useState('');
  const [newCollaborator, setNewCollaborator] = useState('');

  // Load the list of agents once (for reassign and collaborators)
  useEffect(() => {
    getUsers()
      .then((result) => setAgents(result.users.filter((u) => u.role === 'agent')))
      .catch(() => setAgents([]));
  }, []);

  // Load the ticket when the page opens, and again after every action
  useEffect(() => {
    let ignore = false;

    getTicket(id)
      .then((result) => {
        if (ignore) return;
        setData(result);
        setLoadError('');
      })
      .catch((err) => {
        if (!ignore) setLoadError(err.message);
      });

    return () => {
      ignore = true;
    };
  }, [id, reloadKey]);

  // Runs one action, shows the server's message if it is refused, then reloads.
  // Returns true or false so the caller knows whether it worked.
  async function runAction(action) {
    setBusy(true);
    setError('');
    try {
      await action();
      setReloadKey(reloadKey + 1);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  // ----- page-level states -----
  if (loadError) {
    return (
      <>
        <Link className="text-sm text-muted hover:underline" to="/queue">← Back to queue</Link>
        <div className="mt-4">
          <Notice tone="error">{loadError}</Notice>
        </div>
      </>
    );
  }

  if (data === null) {
    return <p className="text-muted">Loading...</p>;
  }

  const ticket = data.ticket;
  const sla = data.sla;
  const collaborators = data.collaborators;

  const isPrimary = ticket.primary_assignee_id === user.id;
  const canManageCollaborators = isSupervisor || isPrimary;

  const reassignOptions = agents.filter((a) => a.id !== ticket.primary_assignee_id);
  const collaboratorIds = collaborators.map((c) => c.id);
  const collaboratorOptions = agents.filter(
    (a) => a.id !== ticket.primary_assignee_id && collaboratorIds.includes(a.id) === false
  );

  // ----- handlers -----
  function handleStatus(status) {
    if (status === 'closed' && !window.confirm('Close this ticket?')) return;
    runAction(() => changeTicketStatus(ticket.id, status));
  }

  function handleReply(mode, text) {
    if (mode === 'customer') {
      return runAction(() => logCustomerReply(ticket.id, text));
    }
    return runAction(() => addReply(ticket.id, text, mode === 'internal'));
  }

  async function handleReassign() {
    if (!newAssignee) {
      setError('Choose an agent to reassign to.');
      return;
    }
    const worked = await runAction(() => reassignTicket(ticket.id, Number(newAssignee)));
    if (worked) setNewAssignee('');
  }

  async function handleAddCollaborator() {
    if (!newCollaborator) {
      setError('Choose an agent to add.');
      return;
    }
    const worked = await runAction(() => addCollaborator(ticket.id, Number(newCollaborator)));
    if (worked) setNewCollaborator('');
  }

  function handleArchiveToggle() {
    if (ticket.archived_at) {
      runAction(() => restoreTicket(ticket.id));
    } else {
      runAction(() => archiveTicket(ticket.id));
    }
  }

  return (
    <>
      <Link className="text-sm text-muted hover:underline" to="/queue">← Back to queue</Link>

      <header className="mb-6 mt-3">
        <div className="text-sm text-muted">Ticket #{ticket.id}</div>
        <h1 className="mt-1">{ticket.subject}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <StatusBadge status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
          <SlaBadge sla={sla} />
        </div>
      </header>

      {ticket.archived_at && (
        <Notice tone="info">This ticket is archived, so it is hidden from the default queue.</Notice>
      )}
      {error && <Notice tone="error">{error}</Notice>}

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        {/* Left: description, timeline, reply box */}
        <div className="grid min-w-0 gap-6">
          <section className="panel">
            <h2>Description</h2>
            <div className="mt-2 whitespace-pre-wrap break-words">{ticket.description}</div>
          </section>

          <section>
            <h2 className="mb-3">Timeline</h2>
            <Timeline events={data.timeline} />
          </section>

          <ReplyBox onSubmit={handleReply} busy={busy} />
        </div>

        {/* Right: details and actions */}
        <aside className="grid gap-4">
          <section className="panel">
            <h2>Details</h2>
            <dl className="mt-2">
              <Row label="Requester">
                {ticket.requester_name}
                <div className="text-sm font-normal text-muted">{ticket.requester_email}</div>
              </Row>
              <Row label="Category">{CATEGORY_LABELS[ticket.category]}</Row>
              <Row label="Assignee">{ticket.assignee_name || 'Unassigned'}</Row>
              <Row label="Created">{formatDateTime(ticket.created_at)}</Row>
              <Row label="Last update">{formatDateTime(ticket.updated_at)}</Row>
              <Row label="Response time">
                <SlaBadge sla={sla} />
                <div className="text-sm font-normal text-muted">
                  Target {formatDuration(sla.targetSeconds)}, used {formatDuration(sla.elapsedSeconds)}
                </div>
              </Row>
            </dl>
          </section>

          <section className="panel">
            <h2>Actions</h2>

            <div className="mt-3 grid gap-2">
              {data.allowedMoves.map((status) => (
                <button
                  key={status}
                  className={'btn btn-block ' + (status === 'resolved' ? 'btn-primary' : 'btn-quiet')}
                  disabled={busy}
                  onClick={() => handleStatus(status)}
                >
                  {statusActionLabel(ticket.status, status)}
                </button>
              ))}

              {data.allowedMoves.length === 0 && (
                <p className="!mb-0 text-sm">
                  {ticket.status === 'pending'
                    ? 'Waiting on the customer. Log their reply to continue.'
                    : 'No status changes are available for you here.'}
                </p>
              )}

              <button className="btn btn-quiet btn-block" disabled={busy} onClick={handleArchiveToggle}>
                {ticket.archived_at ? 'Restore ticket' : 'Archive ticket'}
              </button>

              <Link className="btn btn-quiet btn-block text-center" to={'/tickets/' + ticket.id + '/edit'}>
                Edit details
              </Link>
            </div>
          </section>

          {isSupervisor && (
            <section className="panel">
              <h2>Reassign</h2>
              <div className="mt-3 grid gap-2">
                <select className="input" aria-label="New assignee" value={newAssignee}
                  onChange={(e) => setNewAssignee(e.target.value)}>
                  <option value="">Choose an agent...</option>
                  {reassignOptions.map((agent) => (
                    <option key={agent.id} value={agent.id}>{agent.name}</option>
                  ))}
                </select>
                <button className="btn btn-primary btn-block" disabled={busy} onClick={handleReassign}>
                  Reassign ticket
                </button>
              </div>
            </section>
          )}

          <section className="panel">
            <h2>Collaborators</h2>

            {collaborators.length === 0 ? (
              <p className="!mb-0 mt-2 text-sm">No collaborators yet.</p>
            ) : (
              <ul className="mt-2 grid gap-1">
                {collaborators.map((c) => (
                  <li key={c.id} className="font-medium">{c.name}</li>
                ))}
              </ul>
            )}

            {canManageCollaborators && (
              <div className="mt-4 grid gap-2">
                <select className="input" aria-label="Add collaborator" value={newCollaborator}
                  onChange={(e) => setNewCollaborator(e.target.value)}>
                  <option value="">Add an agent...</option>
                  {collaboratorOptions.map((agent) => (
                    <option key={agent.id} value={agent.id}>{agent.name}</option>
                  ))}
                </select>
                <button className="btn btn-quiet btn-block" disabled={busy} onClick={handleAddCollaborator}>
                  Add collaborator
                </button>
              </div>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}