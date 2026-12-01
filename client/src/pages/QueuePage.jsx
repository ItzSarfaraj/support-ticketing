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

    // Object.assign copies the filters into a new object and adds paging to it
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
    const next = Object.assign({}, filters); // copy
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
      <header className="page-head-row">
        <div>
          <h1>Queue</h1>
          <p>
            {isSupervisor
              ? 'Every ticket in the queue.'
              : 'Tickets where you are the assignee or a collaborator.'}
          </p>
        </div>
        <div className="head-actions">
          <button className="btn btn-quiet" onClick={handleExport}>
            Export CSV
          </button>
          <Link className="btn btn-primary" to="/tickets/new">
            New ticket
          </Link>
        </div>
      </header>

      <form className="search-form" onSubmit={handleSearch}>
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

      <div className="filters">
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

      <div className="filter-checks">
        {isSupervisor && (
          <label>
            <input type="checkbox" checked={filters.mine}
              onChange={(e) => changeFilter('mine', e.target.checked)} />
            Only my tickets
          </label>
        )}
        <label>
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
        <div className="bulk-bar">
          <strong>{selected.length} selected</strong>
          <select className="input" aria-label="Reassign to" value={bulkAgent}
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

      <div className={loading ? 'table-wrap loading' : 'table-wrap'}>
        {data === null && loading && <p className="empty">Loading...</p>}

        {data !== null && tickets.length === 0 && (
          <p className="empty">No tickets match these filters.</p>
        )}

        {tickets.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                {isSupervisor && (
                  <th className="col-check">
                    <input type="checkbox" aria-label="Select all tickets on this page"
                      checked={allSelected} onChange={toggleAll} />
                  </th>
                )}
                <th>ID</th>
                <th>Subject</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Category</th>
                <th>Assignee</th>
                <th>Response time</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id}>
                  {isSupervisor && (
                    <td className="col-check">
                      <input type="checkbox" aria-label={'Select ticket ' + ticket.id}
                        checked={selected.includes(ticket.id)}
                        onChange={() => toggleOne(ticket.id)} />
                    </td>
                  )}
                  <td className="ticket-id">#{ticket.id}</td>
                  <td><Link to={'/tickets/' + ticket.id}>{ticket.subject}</Link></td>
                  <td><StatusBadge status={ticket.status} /></td>
                  <td><PriorityBadge priority={ticket.priority} /></td>
                  <td>{CATEGORY_LABELS[ticket.category]}</td>
                  <td>{ticket.assignee_name || 'Unassigned'}</td>
                  <td><SlaBadge sla={ticket.sla} /></td>
                  <td>{formatDateTime(ticket.updated_at)}</td>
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