import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboard } from '../api/dashboard';
import Notice from '../components/Notice';
import { STATUS_LABELS, formatWeek } from '../utils/format';

function StatCard({ label, caption, value, danger, to }) {
  const valueColor = danger && value > 0 ? 'text-danger' : 'text-ink';

  const content = (
    <>
      <div className="text-sm text-muted">{label}</div>
      <div className={'font-heading mt-1 text-4xl font-bold tabular-nums ' + valueColor}>{value}</div>
      <div className="mt-1 text-xs text-muted">{caption}</div>
    </>
  );

  if (to) {
    return (
      <Link to={to} className="panel block hover:border-muted">
        {content}
      </Link>
    );
  }
  return <div className="panel">{content}</div>;
}

const TH = 'border-b border-line px-3.5 py-3 text-sm font-semibold text-muted';
const TD = 'border-b border-line px-3.5 py-3 tabular-nums [&:first-child]:font-medium';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    getDashboard()
      .then((result) => {
        if (!ignore) setData(result);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const firstName = user.name.split(' ')[0];

  if (error) return <Notice tone="error">{error}</Notice>;
  if (data === null) return <p className="text-muted">Loading...</p>;

  const h = data.headline;

  // The longest bar is 100%, and the others are shown relative to it
  const statusCounts = data.byStatus.map((row) => row.count);
  const maxStatus = Math.max(1, ...statusCounts);
  const weekCounts = data.resolvedPerWeek.map((week) => week.resolved);
  const maxWeek = Math.max(1, ...weekCounts);

  return (
    <>
      <header className="mb-6">
        <h1>Hello, {firstName}</h1>
        <p className="mt-1 text-muted">
          {user.role === 'supervisor'
            ? 'Numbers for the whole queue.'
            : 'Numbers for tickets where you are the assignee or a collaborator.'}
        </p>
      </header>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Open tickets" caption="New and open" value={h.openTickets} to="/queue" />
        <StatCard label="Pending on customer" caption="Clock paused" value={h.pendingTickets} />
        <StatCard label="Resolved this week" caption="Since Monday" value={h.resolvedThisWeek} />
        <StatCard label="Breaching" caption="Past the target response time" value={h.breaching} danger to="/alerts" />
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <section className="panel">
          <h2>Tickets by status</h2>
          <div className="mt-4 grid gap-3">
            {data.byStatus.map((row) => (
              <div key={row.status} className="grid grid-cols-[90px_1fr_40px] items-center gap-3">
                <span>{STATUS_LABELS[row.status]}</span>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{ width: (row.count / maxStatus) * 100 + '%' }}
                  />
                </div>
                <span className="text-right tabular-nums">{row.count}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <h2>Resolved per week</h2>
          <p className="mb-0 mt-1 text-sm">Last eight weeks, weeks start on Monday.</p>
          <div
            className="mt-4 flex gap-3"
            role="img"
            aria-label="Tickets resolved per week over the last eight weeks"
          >
            {data.resolvedPerWeek.map((week) => (
              <div key={week.week_start} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-sm tabular-nums">{week.resolved}</span>
                <div className="flex h-32 w-full items-end">
                  <div
                    className="w-full rounded-t bg-brand"
                    style={{
                      height: (week.resolved / maxWeek) * 100 + '%',
                      minHeight: week.resolved > 0 ? '4px' : '2px',
                    }}
                  />
                </div>
                <span className="text-xs text-muted">{formatWeek(week.week_start)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {user.role === 'supervisor' && (
        <section className="panel">
          <h2>Tickets by agent</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className={TH}>Agent</th>
                  <th className={TH}>New</th>
                  <th className={TH}>Open</th>
                  <th className={TH}>Pending</th>
                  <th className={TH}>Resolved</th>
                  <th className={TH}>Closed</th>
                  <th className={TH}>Total</th>
                </tr>
              </thead>
              <tbody>
                {data.byAgent.map((agent) => (
                  <tr key={agent.id}>
                    <td className={TD}>{agent.name}</td>
                    <td className={TD}>{agent.new_count}</td>
                    <td className={TD}>{agent.open_count}</td>
                    <td className={TD}>{agent.pending_count}</td>
                    <td className={TD}>{agent.resolved_count}</td>
                    <td className={TD}>{agent.closed_count}</td>
                    <td className={TD + ' font-semibold'}>{agent.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mb-0 mt-3 text-sm">
            Unassigned tickets: <strong>{data.unassigned}</strong>
          </p>
        </section>
      )}
    </>
  );
}