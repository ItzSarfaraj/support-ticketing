import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getUsers } from '../api/users';
import { getTickets, downloadTicketsCsv, bulkClose, bulkReassign } from '../api/tickets';
import { StatusBadge, PriorityBadge, SlaBadge } from '../components/Badges';
import Pagination from '../components/Pagination';
import BulkReport from '../components/BulkReport';
import Notice from '../components/Notice';
import { formatDateTime, STATUS_LABELS, PRIORITY_LABELS, CATEGORY_LABELS } from '../utils/format';

const EMPTY_FILTERS = {
  search: '',
  status: '',
  priority: '',
  category: '',
  assignee: '',
  sort: 'created_at',
  order: 'desc',
  archived: false,
  mine: false,
};

// Table cell styles, written once
const TH = 'whitespace-nowrap border-b border-line px-3.5 py-3 text-sm font-semibold text-muted';
const TD = 'border-b border-line px-3.5 py-3 align-middle';

export default function QueuePage() {
  const { user } = useAuth();
  const isSupervisor = user.role === 'supervisor';

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [searchText, setSearchText] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [agents, setAgents] = useState([]);
  const [selected, setSelected] = useState([]);
  const [bulkAgent, setBulkAgent] = useState('');
  const [report, setReport] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState(false);

  // Load the list of agents once (for the assignee filter and bulk reassign)
  useEffect(() => {
    getUsers()
      .then((result) => setAgents(result.users.filter((u) => u.role === 'agent')))
      .catch(() => setAgents([]));
  }, []);

  // Load tickets whenever the filters, the page or reloadKey change
  useEffect(() => {
    let ignore = false; // stops an old, slow response from overwriting a newer one
    setLoading(true);

    const params = Object.assign({}, filters, { page: page, pageSize: 20 });

    getTickets(params)
      .then((result) => {
        if (ignore) return;
        setData(result);
        setError('');
        setSelected([]);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [filters, page, reloadKey]);

  // ----- filters -----
  function changeFilter(name, value) {
    const next = Object.assign({}, filters);
    next[name] = value;
    setFilters(next);
    setPage(1); // a new filter always starts at the first page
  }

  function handleSearch(event) {
    event.preventDefault();
    changeFilter('search', searchText.trim());
  }

  function resetFilters() {
    setFilters(EMPTY_FILTERS);
    setSearchText('');
    setPage(1);
  }

  // ----- selection -----
  const tickets = data ? data.tickets : [];
  const allSelected = tickets.length > 0 && selected.length === tickets.length;

  function toggleOne(id) {
    if (selected.includes(id)) {
      setSelected(selected.filter((x) => x !== id));
    } else {
      setSelected(selected.concat([id]));
    }
  }

  function toggleAll() {
    if (allSelected) {
      setSelected([]);
    } else {
      setSelected(tickets.map((t) => t.id));
    }
  }

  // ----- CSV -----
  async function handleExport() {
    setError('');
    try {
      await downloadTicketsCsv(filters);
    } catch (err) {
      setError(err.message);
    }
  }

  // ----- bulk actions -----
  async function runBulk(title, action) {
    setBusy(true);
    setError('');
    try {
      const result = await action();
      setReport({ title: title, results: result.results, summary: result.summary });
      setReloadKey(reloadKey + 1); // reload the list to show the changes
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleBulkClose() {
    if (!window.confirm('Close ' + selected.length + ' selected ticket(s)?')) return;
    runBulk('Bulk close', () => bulkClose(selected));
  }

  function handleBulkReassign() {
    if (!bulkAgent) {
      setError('Choose an agent to reassign to.');
      return;
    }
    runBulk('Bulk reassign', () => bulkReassign(selected, Number(bulkAgent)));
  }

  // ----- page -----
  return (
    <>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1>Queue</h1>
          <p className="mt-1 text-muted">
            {isSupervisor
              ? 'Every ticket in the queue.'
              : 'Tickets where you are the assignee or a collaborator.'}
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-quiet" onClick={handleExport}>
            Export CSV
          </button>
          <Link className="btn btn-primary" to="/tickets/new">
            New ticket
          </Link>
        </div>
      </header>

      <form className="mb-3 flex gap-2" onSubmit={handleSearch}>
        <input
          className="input"
          type="search"
          placeholder="Search subject and description"
          aria-label="Search subject and description"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
        <button className="btn btn-primary" type="submit">
          Search
        </button>
      </form>

      <div className="mb-3 grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2.5">
        <select className="input" aria-label="Status" value={filters.status}
          onChange={(e) => changeFilter('status', e.target.value)}>
          <option value="">All statuses</option>
          {Object.keys(STATUS_LABELS).map((key) => (
            <option key={key} value={key}>{STATUS_LABELS[key]}</option>
          ))}
        </select>

        <select className="input" aria-label="Priority" value={filters.priority}
          onChange={(e) => changeFilter('priority', e.target.value)}>
          <option value="">All priorities</option>
          {Object.keys(PRIORITY_LABELS).map((key) => (
            <option key={key} value={key}>{PRIORITY_LABELS[key]}</option>
          ))}
        </select>

        <select className="input" aria-label="Category" value={filters.category}
          onChange={(e) => changeFilter('category', e.target.value)}>
          <option value="">All categories</option>
          {Object.keys(CATEGORY_LABELS).map((key) => (
            <option key={key} value={key}>{CATEGORY_LABELS[key]}</option>
          ))}
        </select>

        <select className="input" aria-label="Assignee" value={filters.assignee}
          onChange={(e) => changeFilter('assignee', e.target.value)}>
          <option value="">All assignees</option>
          <option value="unassigned">Unassigned</option>
          {agents.map((agent) => (
            <option key={agent.id} value={agent.id}>{agent.name}</option>
          ))}
        </select>

        <select className="input" aria-label="Sort by" value={filters.sort}
          onChange={(e) => changeFilter('sort', e.target.value)}>
          <option value="created_at">Sort: created date</option>
          <option value="updated_at">Sort: last update</option>
          <option value="priority">Sort: priority</option>
        </select>

        <select className="input" aria-label="Sort direction" value={filters.order}
          onChange={(e) => changeFilter('order', e.target.value)}>
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-5">
        {isSupervisor && (
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={filters.mine}
              onChange={(e) => changeFilter('mine', e.target.checked)} />
            Only my tickets
          </label>
        )}
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={filters.archived}
            onChange={(e) => changeFilter('archived', e.target.checked)} />
          Show archived
        </label>
        <button className="btn btn-quiet btn-sm" onClick={resetFilters}>
          Reset filters
        </button>
      </div>

      {error && <Notice tone="error">{error}</Notice>}
      {report && <BulkReport report={report} onClose={() => setReport(null)} />}

      {isSupervisor && selected.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2.5 rounded-lg border border-brand/25 bg-brand-soft px-4 py-2.5">
          <strong>{selected.length} selected</strong>
          <select className="input w-auto min-w-44" aria-label="Reassign to" value={bulkAgent}
            onChange={(e) => setBulkAgent(e.target.value)}>
            <option value="">Reassign to...</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>{agent.name}</option>
            ))}
          </select>
          <button className="btn btn-primary btn-sm" disabled={busy} onClick={handleBulkReassign}>
            Reassign
          </button>
          <button className="btn btn-quiet btn-sm" disabled={busy} onClick={handleBulkClose}>
            Close tickets
          </button>
          <button className="btn btn-quiet btn-sm" onClick={() => setSelected([])}>
            Clear
          </button>
        </div>
      )}

      <div
        className={
          'overflow-x-auto rounded-lg border border-line bg-surface ' + (loading ? 'opacity-60' : '')
        }
      >
        {data === null && loading && <p className="p-8 text-center text-muted">Loading...</p>}

        {data !== null && tickets.length === 0 && (
          <p className="p-8 text-center text-muted">No tickets match these filters.</p>
        )}

        {tickets.length > 0 && (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                {isSupervisor && (
                  <th className={TH + ' w-10'}>
                    <input type="checkbox" aria-label="Select all tickets on this page"
                      checked={allSelected} onChange={toggleAll} />
                  </th>
                )}
                <th className={TH}>ID</th>
                <th className={TH}>Subject</th>
                <th className={TH}>Status</th>
                <th className={TH}>Priority</th>
                <th className={TH}>Category</th>
                <th className={TH}>Assignee</th>
                <th className={TH}>Response time</th>
                <th className={TH}>Updated</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id} className="hover:bg-slate-50 [&:last-child>td]:border-b-0">
                  {isSupervisor && (
                    <td className={TD + ' w-10'}>
                      <input type="checkbox" aria-label={'Select ticket ' + ticket.id}
                        checked={selected.includes(ticket.id)}
                        onChange={() => toggleOne(ticket.id)} />
                    </td>
                  )}
                  <td className={TD + ' tabular-nums text-muted'}>#{ticket.id}</td>
                  <td className={TD}>
                    <Link className="font-semibold text-ink hover:underline" to={'/tickets/' + ticket.id}>
                      {ticket.subject}
                    </Link>
                  </td>
                  <td className={TD}><StatusBadge status={ticket.status} /></td>
                  <td className={TD}><PriorityBadge priority={ticket.priority} /></td>
                  <td className={TD}>{CATEGORY_LABELS[ticket.category]}</td>
                  <td className={TD}>{ticket.assignee_name || 'Unassigned'}</td>
                  <td className={TD}><SlaBadge sla={ticket.sla} /></td>
                  <td className={TD + ' whitespace-nowrap text-sm text-muted'}>
                    {formatDateTime(ticket.updated_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {data !== null && (
        <Pagination page={page} totalPages={data.totalPages} total={data.total} onChange={setPage} />
      )}
    </>
  );
}