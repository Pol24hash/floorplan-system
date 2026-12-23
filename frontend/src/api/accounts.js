import { http } from './http.js';

export const authApi = {
  password: (current, next) => http('/api/auth/password', { method: 'POST', body: { current, next } }),
};
export const usersApi = {
  list: () => http('/api/users'),
  add: (u) => http('/api/users', { method: 'POST', body: u }),
  update: (id, data) => http(`/api/users/${id}`, { method: 'PUT', body: data }),
  remove: (id) => http(`/api/users/${id}`, { method: 'DELETE' }),
};
export const historyApi = {
  list: ({ box, limit } = {}) => http(`/api/history?${new URLSearchParams({ ...(box ? { box } : {}), limit: limit || 100 })}`),
};
