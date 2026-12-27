import { http } from './http.js';

export const unitsApi = {
  list: () => http('/api/units'),
  sync: () => http('/api/units/sync', { method: 'POST' }),
  add: (u) => http('/api/units', { method: 'POST', body: u }),
  update: (id, data) => http(`/api/units/${id}`, { method: 'PUT', body: data }),
  remove: (id) => http(`/api/units/${id}`, { method: 'DELETE' }),
};
