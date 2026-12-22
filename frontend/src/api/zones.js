import { http } from './http.js';

export const zonesApi = {
  list: () => http('/api/zones'),
  add: (z) => http('/api/zones', { method: 'POST', body: z }),
  update: (id, data) => http(`/api/zones/${id}`, { method: 'PUT', body: data }),
  remove: (id) => http(`/api/zones/${id}`, { method: 'DELETE' }),
};
