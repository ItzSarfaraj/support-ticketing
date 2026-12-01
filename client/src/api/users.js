import { api } from './client';

export function getUsers() {
  return api('/users');
}