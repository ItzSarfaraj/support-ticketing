import { api } from './client';

export function getAlerts() {
  return api('/alerts');
}

export function getAlertCount() {
  return api('/alerts/count');
}

export function acknowledgeAlert(ticketId) {
  return api('/alerts/' + ticketId + '/acknowledge', { method: 'POST' });
}