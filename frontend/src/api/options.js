import { http } from './http.js';

export const optionsApi = {
  list: (kind) => http(`/api/options/${kind}`),
  add: (kind, name) => http(`/api/options/${kind}`, { method: 'POST', body: { name } }),
};
