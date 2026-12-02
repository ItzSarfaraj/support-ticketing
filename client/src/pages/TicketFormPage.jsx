import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getUsers } from '../api/users';
import { getTicket, createTicket, updateTicket } from '../api/tickets';
import Notice from '../components/Notice';
import { PRIORITY_LABELS, CATEGORY_LABELS } from '../utils/format';

const EMPTY_FORM = {
  subject: '',
  description: '',
  requesterName: '',
  requesterEmail: '',
  priority: 'medium',
  category: 'other',
  primaryAssigneeId: '',
};

// A label with the input inside it
function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block font-semibold">{label}</span>
      {children}
    </label>
  );
}

export default function TicketFormPage() {
  const { id } = useParams(); // undefined on /tickets/new
  const isEdit = id !== undefined;
  const { user } = useAuth();
  const isSupervisor = user.role === 'supervisor';
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // A supervisor creating a ticket can choose the assignee
  useEffect(() => {
    if (isEdit || !isSupervisor) return;
    getUsers()
      .then((result) => setAgents(result.users.filter((u) => u.role === 'agent')))
      .catch(() => setAgents([]));
  }, [isEdit, isSupervisor]);

  // When editing, load the ticket and fill the form
  useEffect(() => {
    if (!isEdit) return;
    getTicket(id)
      .then((result) => {
        const t = result.ticket;
        setForm({
          subject: t.subject,
          description: t.description,
          requesterName: t.requester_name,
          requesterEmail: t.requester_email,
          priority: t.priority,
          category: t.category,
          primaryAssigneeId: '',
        });
        setLoading(false);
      })
      .catch((err) => {
        setLoadError(err.message);
        setLoading(false);
      });
  }, [id, isEdit]);

  function setField(name, value) {
    const next = Object.assign({}, form);
    next[name] = value;
    setForm(next);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);

    const fields = {
      subject: form.subject,
      description: form.description,
      requesterName: form.requesterName,
      requesterEmail: form.requesterEmail,
      priority: form.priority,
      category: form.category,
    };
    if (!isEdit && isSupervisor && form.primaryAssigneeId) {
      fields.primaryAssigneeId = Number(form.primaryAssigneeId);
    }

    try {
      const result = isEdit ? await updateTicket(id, fields) : await createTicket(fields);
      navigate('/tickets/' + result.ticket.id);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (loading) return <p className="text-muted">Loading...</p>;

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

  return (
    <>
      <Link
        className="text-sm text-muted hover:underline"
        to={isEdit ? '/tickets/' + id : '/queue'}
      >
        ← {isEdit ? 'Back to ticket' : 'Back to queue'}
      </Link>

      <h1 className="mb-6 mt-3">{isEdit ? 'Edit ticket #' + id : 'New ticket'}</h1>

      {error && <Notice tone="error">{error}</Notice>}

      <form className="panel grid max-w-3xl gap-4" onSubmit={handleSubmit}>
        <Field label="Subject">
          <input className="input" value={form.subject} maxLength={200} required
            onChange={(e) => setField('subject', e.target.value)} />
        </Field>

        <Field label="Description">
          <textarea className="input min-h-32" value={form.description} required
            onChange={(e) => setField('description', e.target.value)} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Requester name">
            <input className="input" value={form.requesterName} required
              onChange={(e) => setField('requesterName', e.target.value)} />
          </Field>
          <Field label="Requester email">
            <input className="input" type="email" value={form.requesterEmail} required
              onChange={(e) => setField('requesterEmail', e.target.value)} />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Priority">
            <select className="input" value={form.priority}
              onChange={(e) => setField('priority', e.target.value)}>
              {Object.keys(PRIORITY_LABELS).map((key) => (
                <option key={key} value={key}>{PRIORITY_LABELS[key]}</option>
              ))}
            </select>
          </Field>
          <Field label="Category">
            <select className="input" value={form.category}
              onChange={(e) => setField('category', e.target.value)}>
              {Object.keys(CATEGORY_LABELS).map((key) => (
                <option key={key} value={key}>{CATEGORY_LABELS[key]}</option>
              ))}
            </select>
          </Field>
        </div>

        {!isEdit && isSupervisor && (
          <Field label="Assign to">
            <select className="input" value={form.primaryAssigneeId}
              onChange={(e) => setField('primaryAssigneeId', e.target.value)}>
              <option value="">Leave unassigned</option>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>{agent.name}</option>
              ))}
            </select>
          </Field>
        )}

        {!isEdit && !isSupervisor && (
          <p className="text-sm text-muted">This ticket will be assigned to you.</p>
        )}

        <p className="text-sm text-muted">
          Priority sets the target response time. To change the assignee of an existing ticket,
          a supervisor uses Reassign on the ticket page.
        </p>

        <div className="flex gap-2">
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? 'Saving…' : isEdit ? 'Save changes' : 'Create ticket'}
          </button>
          <Link className="btn btn-quiet" to={isEdit ? '/tickets/' + id : '/queue'}>
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}