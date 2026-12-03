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

// A labelled progress bar, value is a whole number from 0 to 100
function HealthBar({ label, value, caption, tone }) {
  const shown = Math.max(0, Math.min(100, value));
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="font-semibold tabular-nums">{shown}%</span>
      </div>
      <div
        className="h-2.5 overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-label={label}
        aria-valuenow={shown}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={'h-full rounded-full transition-all duration-700 ' + tone}
          style={{ width: shown + '%' }}
        />
      </div>
      <p className="mb-0 mt-1 text-xs text-muted">{caption}</p>
    </div>
  );
}

// A small number with a label, used in the highlights panel
function Highlight({ label, value, note }) {
  return (
    <div className="rounded-lg border border-line px-4 py-3">
      <div className="text-sm text-muted">{label}</div>
      <div className="font-heading mt-0.5 text-2xl font-bold tabular-nums">{value}</div>
      <div className="text-xs text-muted">{note}</div>
    </div>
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

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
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

  // Numbers for the health panel, worked out from what the API already sends
  const countOf = (key) => {
    const row = byStatus.find((r) => r.key === key);
    return row ? row.value : 0;
  };
  const activeTickets = countOf('new') + countOf('open') + countOf('pending');
  const finishedTickets = countOf('resolved') + countOf('closed');
  const allTickets = activeTickets + finishedTickets;

  const resolutionRate = allTickets > 0 ? Math.round((finishedTickets / allTickets) * 100) : 0;
  const onTrack = Math.max(activeTickets - h.breaching, 0);
  const slaHealth = activeTickets > 0 ? Math.round((onTrack / activeTickets) * 100) : 100;
  const waitingOnUs = countOf('new') + countOf('open');
  const ourShare = activeTickets > 0 ? Math.round((waitingOnUs / activeTickets) * 100) : 0;

  // Numbers for the highlights panel
  let weekTotal = 0;
  let bestWeek = null;
  for (const week of weekly) {
    weekTotal = weekTotal + week.value;
    if (bestWeek === null || week.value > bestWeek.value) bestWeek = week;
  }
  const weekAverage = weekly.length > 0 ? (weekTotal / weekly.length).toFixed(1) : '0';

  const isSupervisor = user.role === 'supervisor';

  return (
    <>
      <header className="mb-6 flex animate-rise flex-wrap items-end justify-between gap-4">
        <div>
          <h1>
            {greeting()}, {firstName}
          </h1>
          <p className="mt-1 text-muted">
            {isSupervisor
              ? 'Numbers for the whole queue.'
              : 'Numbers for tickets where you are the assignee or a collaborator.'}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/queue" className="btn btn-primary">
            Open queue
          </Link>
          <Link to="/alerts" className="btn btn-quiet">
            View alerts
          </Link>
        </div>
      </header>

      {h.breaching > 0 && (
        <Link
          to="/alerts"
          className="mb-6 flex animate-rise items-center justify-between gap-4 rounded-xl bg-danger-soft px-5 py-4 text-danger transition-opacity hover:opacity-90"
        >
          <span className="font-semibold">
            {h.breaching} {h.breaching === 1 ? 'ticket is' : 'tickets are'} past the target response
            time.
          </span>
          <span className="whitespace-nowrap text-sm font-semibold underline">Review alerts</span>
        </Link>
      )}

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

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <section className="panel animate-rise" style={rise(7)}>
          <h2>Queue health</h2>
          <p className="mb-5 mt-1 text-sm">How the queue is doing right now.</p>
          <div className="grid gap-5">
            <HealthBar
              label="Resolution rate"
              value={resolutionRate}
              tone="bg-violet-500"
              caption={finishedTickets + ' of ' + allTickets + ' tickets are resolved or closed'}
            />
            <HealthBar
              label="Within target response time"
              value={slaHealth}
              tone={h.breaching > 0 ? 'bg-amber-500' : 'bg-brand'}
              caption={onTrack + ' of ' + activeTickets + ' active tickets are on track'}
            />
            <HealthBar
              label="Waiting on us"
              value={ourShare}
              tone="bg-blue-500"
              caption={waitingOnUs + ' active tickets need a reply from the team'}
            />
          </div>
        </section>

        <section className="panel animate-rise" style={rise(8)}>
          <h2>Weekly highlights</h2>
          <p className="mb-5 mt-1 text-sm">From the last eight weeks of resolved tickets.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Highlight label="Resolved in total" value={weekTotal} note="Across all eight weeks" />
            <Highlight label="Average per week" value={weekAverage} note="Resolved tickets" />
            <Highlight
              label="Best week"
              value={bestWeek ? bestWeek.value : 0}
              note={bestWeek ? 'Week of ' + bestWeek.label : 'No resolved tickets yet'}
            />
            <Highlight
              label="Active right now"
              value={activeTickets}
              note="New, open and pending"
            />
          </div>
        </section>
      </div>

      {isSupervisor && (
        <section className="panel animate-rise" style={rise(9)}>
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