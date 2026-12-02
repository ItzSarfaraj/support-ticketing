import { STATUS_LABELS, formatDateTime } from '../utils/format';

// One plain sentence for each kind of event that is not a reply
function describe(event) {
  const who = event.actor_name || 'The customer';

  if (event.type === 'created') return who + ' created the ticket.';
  if (event.type === 'status_change') {
    return (
      who + ' changed the status from ' + STATUS_LABELS[event.old_value] +
      ' to ' + STATUS_LABELS[event.new_value] + '.'
    );
  }
  if (event.type === 'reassigned') {
    return who + ' reassigned the ticket from ' + event.old_value + ' to ' + event.new_value + '.';
  }
  if (event.type === 'collaborator_added') {
    return who + ' added ' + event.new_value + ' as a collaborator.';
  }
  if (event.type === 'archived') return who + ' archived the ticket.';
  if (event.type === 'restored') return who + ' restored the ticket.';
  return who + ' did something.';
}

function ReplyCard({ event }) {
  const isCustomer = event.author_type === 'customer';
  const isInternal = event.is_internal;

  let box = 'border-line bg-surface';
  let tag = 'Reply to customer';
  if (isCustomer) {
    box = 'border-blue-200 bg-blue-50';
    tag = 'Customer';
  }
  if (isInternal) {
    box = 'border-amber-200 bg-amber-50';
    tag = 'Internal note';
  }

  return (
    <li className={'rounded-lg border px-4 py-3 ' + box}>
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>
          <strong>{event.actor_name || 'Customer'}</strong>
          <span className="ml-2 text-muted">{tag}</span>
        </span>
        <span className="text-muted">{formatDateTime(event.created_at)}</span>
      </div>
      <div className="whitespace-pre-wrap break-words">{event.body}</div>
    </li>
  );
}

export default function Timeline({ events }) {
  return (
    <ul className="grid gap-3">
      {events.map((event) =>
        event.type === 'reply' ? (
          <ReplyCard key={event.id} event={event} />
        ) : (
          <li key={event.id} className="flex items-start gap-3 px-1 text-sm text-muted">
            <span className="mt-2 size-2 shrink-0 rounded-full bg-slate-300" />
            <span className="flex-1">{describe(event)}</span>
            <span className="whitespace-nowrap">{formatDateTime(event.created_at)}</span>
          </li>
        )
      )}
    </ul>
  );
}