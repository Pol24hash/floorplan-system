import { http } from './http.js';

export const boxesApi = {
  list: () => http('/api/boxes'),
  hidden: () => http('/api/boxes/hidden'),
  bulkDelete: (ids) => http('/api/boxes/bulk-delete', { method: 'POST', body: { ids } }),
  add: (box) => http('/api/boxes', { method: 'POST', body: box }),
  remove: (id) => http(`/api/boxes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
