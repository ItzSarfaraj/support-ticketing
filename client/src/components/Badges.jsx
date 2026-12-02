import { STATUS_LABELS, PRIORITY_LABELS, formatDuration } from '../utils/format';

const BADGE = 'inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold';

const STATUS_STYLES = {
  new: 'bg-blue-100 text-blue-800',
  open: 'bg-brand-soft text-brand',
  pending: 'bg-amber-100 text-amber-800',
  resolved: 'bg-violet-100 text-violet-800',
  closed: 'bg-slate-200 text-muted',
};

const PRIORITY_STYLES = {
  urgent: 'bg-ink text-white',
  high: 'bg-orange-100 text-orange-800',
  medium: 'bg-slate-200 text-slate-700',
  low: 'border border-line text-muted',
};

export function StatusBadge({ status }) {
  return <span className={BADGE + ' ' + STATUS_STYLES[status]}>{STATUS_LABELS[status]}</span>;
}

export function PriorityBadge({ priority }) {
  return <span className={BADGE + ' ' + PRIORITY_STYLES[priority]}>{PRIORITY_LABELS[priority]}</span>;
}

// Shows where the ticket stands against its target response time.
// Red is used only for a breach, so it stands out.
export function SlaBadge({ sla }) {
  if (!sla) return null;

  if (sla.state === 'breaching') {
    return <span className={BADGE + ' bg-danger-soft text-danger'}>{formatDuration(sla.remainingSeconds)} over</span>;
  }
  if (sla.state === 'at_risk') {
    return <span className={BADGE + ' bg-amber-100 text-amber-800'}>{formatDuration(sla.remainingSeconds)} left</span>;
  }
  if (sla.state === 'ok') {
    return <span className="whitespace-nowrap text-sm text-muted">{formatDuration(sla.remainingSeconds)} left</span>;
  }
  if (sla.state === 'paused') {
    return <span className="whitespace-nowrap text-sm text-muted">Paused</span>;
  }
  return <span className="whitespace-nowrap text-sm text-muted">Stopped</span>;
}