import { STATUS_LABELS, PRIORITY_LABELS, formatDuration } from '../utils/format';

export function StatusBadge({ status }) {
  return <span className={`badge status-${status}`}>{STATUS_LABELS[status]}</span>;
}

export function PriorityBadge({ priority }) {
  return <span className={`badge priority-${priority}`}>{PRIORITY_LABELS[priority]}</span>;
}

// Shows where the ticket stands against its target response time
export function SlaBadge({ sla }) {
  if (!sla) return null;

  if (sla.state === 'breaching') {
    return <span className="badge sla-breaching">{formatDuration(sla.remainingSeconds)} over</span>;
  }
  if (sla.state === 'at_risk') {
    return <span className="badge sla-at_risk">{formatDuration(sla.remainingSeconds)} left</span>;
  }
  if (sla.state === 'ok') {
    return <span className="sla-text">{formatDuration(sla.remainingSeconds)} left</span>;
  }
  if (sla.state === 'paused') {
    return <span className="sla-text">Paused</span>;
  }
  return <span className="sla-text">Stopped</span>;
}