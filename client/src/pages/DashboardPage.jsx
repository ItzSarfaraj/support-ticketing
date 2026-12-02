import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboard } from '../api/dashboard';
import Notice from '../components/Notice';
import TiltCard from '../components/TiltCard';
import AreaChart from '../components/charts/AreaChart';
import DonutChart from '../components/charts/DonutChart';
import useCountUp from '../hooks/useCountUp';
import { STATUS_LABELS, formatWeek } from '../utils/format';

// One colour per status, in the same order as the status columns in the agent table
const MIX_CLASSES = ['bg-blue-500', 'bg-brand', 'bg-amber-500', 'bg-violet-500', 'bg-slate-400'];
const STATUS_KEYS = Object.keys(STATUS_LABELS);

const TH = 'border-b border-line px-3.5 py-3 text-sm font-semibold text-muted';
const TD = 'border-b border-line px-3.5 py-3 tabular-nums [&:first-child]:font-medium';

function StatCard({ label, caption, value, danger, to, bar }) {
  const shown = useCountUp(value);
  const color = danger && value > 0 ? 'text-danger' : 'text-ink';
  const boxClass =
    "panel relative block h-full overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-1 before:content-[''] " +
    bar;

  const inner = (
    <>
      <div className="flex items-center gap-2 text-sm text-muted">
        {label}
        {danger && value > 0 && (
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-danger opacity-60" />
            <span className="relative inline-flex size-2.5 rounded-full bg-danger" />
          </span>
        )}
      </div>
      <div className={'font-heading mt-1 text-4xl font-bold tabular-nums ' + color}>{shown}</div>
      <div className="mt-1 text-xs text-muted">{caption}</div>
    </>
  );

  return (
    <TiltCard className="h-full">
      {to ? (
        <Link to={to} className={boxClass}>{inner}</Link>
      ) : (
        <div className={boxClass}>{inner}</div>
      )}
    </TiltCard>
  );
}

// A thin bar showing how an agent's tickets split across the five statuses
function MixBar({ counts }) {
  let total = 0;
  for (const count of counts) total = total + count;

  if (total === 0) return <span className="text-muted">-</span>;

  return (
    <div className="flex h-2.5 w-40 overflow-hidden rounded-full bg-slate-200">
      {counts.map((count, i) =>
        count > 0 ? (
          <div
            key={i}
            className={MIX_CLASSES[i]}
            style={{ width: (count / total) * 100 + '%' }}
            title={STATUS_LABELS[STATUS_KEYS[i]] + ': ' + count}
          />
        ) : null
      )}
    </div>
  );
}

// Grey placeholder boxes shown while the numbers load
function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <div className="mb-6 h-14 w-64 animate-pulse rounded bg-slate-200" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-xl bg-slate-200" />
        <div className="h-72 animate-pulse rounded-xl bg-slate-200" />
      </div>
    </div>
  );
}

// Each block fades up a little after the one before it
function rise(index) {
  return { animationDelay: index * 80 + 'ms' };
}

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
  if (data === null) return <DashboardSkeleton />;

  const h = data.headline;

  const cards = [
    { label: 'Open tickets', caption: 'New and open', value: h.openTickets, to: '/queue', bar: 'before:bg-brand' },
    { label: 'Pending on customer', caption: 'Clock paused', value: h.pendingTickets, bar: 'before:bg-amber-500' },
    { label: 'Resolved this week', caption: 'Since Monday', value: h.resolvedThisWeek, bar: 'before:bg-violet-500' },
    {
      label: 'Breaching',
      caption: 'Past the target response time',
      value: h.breaching,
      to: '/alerts',
      bar: 'before:bg-danger',
      danger: true,
    },
  ];

  const weekly = data.resolvedPerWeek.map((week) => ({
    label: formatWeek(week.week_start),
    value: week.resolved,
  }));
  const byStatus = data.byStatus.map((row) => ({ key: row.status, value: row.count }));

  return (
    <>
      <header className="mb-6 animate-rise">
        <h1>Hello, {firstName}</h1>
        <p className="mt-1 text-muted">
          {user.role === 'supervisor'
            ? 'Numbers for the whole queue.'
            : 'Numbers for tickets where you are the assignee or a collaborator.'}
        </p>
      </header>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card, i) => (
          <div key={card.label} className="animate-rise" style={rise(i + 1)}>
            <StatCard {...card} />
          </div>
        ))}
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <section className="panel animate-rise" style={rise(5)}>
          <h2>Tickets by status</h2>
          <p className="mb-4 mt-1 text-sm">Hover a segment or a row to focus on it.</p>
          <DonutChart data={byStatus} labels={STATUS_LABELS} />
        </section>

        <section className="panel animate-rise" style={rise(6)}>
          <h2>Resolved per week</h2>
          <p className="mb-2 mt-1 text-sm">Last eight weeks. Weeks start on Monday.</p>
          <AreaChart data={weekly} unit="resolved" />
        </section>
      </div>

      {user.role === 'supervisor' && (
        <section className="panel animate-rise" style={rise(7)}>
          <h2>Tickets by agent</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className={TH}>Agent</th>
                  <th className={TH}>Mix</th>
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
                  <tr key={agent.id} className="hover:bg-slate-50 [&:last-child>td]:border-b-0">
                    <td className={TD}>{agent.name}</td>
                    <td className={TD}>
                      <MixBar
                        counts={[
                          agent.new_count,
                          agent.open_count,
                          agent.pending_count,
                          agent.resolved_count,
                          agent.closed_count,
                        ]}
                      />
                    </td>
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