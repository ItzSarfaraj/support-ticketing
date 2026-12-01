import { api, apiDownload } from './client';

// Turns { status: 'open', search: '' } into "status=open", skipping empty values
function toQueryString(params) {
  const query = new URLSearchParams();
  for (const key of Object.keys(params)) {
    const value = params[key];
    if (value !== '' && value !== null && value !== undefined && value !== false) {
      query.set(key, value);
    }
  }
  return query.toString();
}

export function getTickets(params) {
  return api('/tickets?' + toQueryString(params));
}

export function downloadTicketsCsv(params) {
  return apiDownload('/tickets/export?' + toQueryString(params), 'tickets.csv');
}

export function bulkClose(ticketIds) {
  return api('/tickets/bulk/close', { method: 'POST', body: { ticketIds: ticketIds } });
}

export function bulkReassign(ticketIds, assigneeId) {
  return api('/tickets/bulk/reassign', {
    method: 'POST',
    body: { ticketIds: ticketIds, assigneeId: assigneeId },
  });
}