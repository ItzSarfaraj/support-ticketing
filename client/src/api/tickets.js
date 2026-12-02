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

export function getTicket(id) {
  return api('/tickets/' + id);
}

export function changeTicketStatus(id, status) {
  return api('/tickets/' + id + '/status', { method: 'POST', body: { status: status } });
}

export function addReply(id, body, isInternal) {
  return api('/tickets/' + id + '/replies', {
    method: 'POST',
    body: { body: body, isInternal: isInternal },
  });
}

export function logCustomerReply(id, body) {
  return api('/tickets/' + id + '/customer-reply', { method: 'POST', body: { body: body } });
}

export function addCollaborator(id, userId) {
  return api('/tickets/' + id + '/collaborators', { method: 'POST', body: { userId: userId } });
}

export function reassignTicket(id, assigneeId) {
  return api('/tickets/' + id + '/reassign', { method: 'POST', body: { assigneeId: assigneeId } });
}

export function archiveTicket(id) {
  return api('/tickets/' + id + '/archive', { method: 'POST' });
}

export function restoreTicket(id) {
  return api('/tickets/' + id + '/restore', { method: 'POST' });
}

export function createTicket(fields) {
  return api('/tickets', { method: 'POST', body: fields });
}

export function updateTicket(id, fields) {
  return api('/tickets/' + id, { method: 'PATCH', body: fields });
}