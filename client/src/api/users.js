import { api } from './client';

export function getUsers() {
  return api('/users');
}

export function createUser(fields) {
  return api('/users', { method: 'POST', body: fields });
}