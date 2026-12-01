export const STATUS_LABELS = {
  new: 'New',
  open: 'Open',
  pending: 'Pending',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

export const CATEGORY_LABELS = {
  bug: 'Bug',
  billing: 'Billing',
  'how-to': 'How-to',
  other: 'Other',
};

export function formatDateTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString([], {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// 4500 seconds becomes "1h 15m". Negative numbers give the same text.
export function formatDuration(totalSeconds) {
  const seconds = Math.abs(Math.round(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours === 0) return minutes + 'm';
  return hours + 'h ' + minutes + 'm';
}