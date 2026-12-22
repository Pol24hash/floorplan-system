import { http } from './http.js';

export const projectsApi = {
  list: () => http('/api/projects'),
  add: (name) => http('/api/projects', { method: 'POST', body: { name } }),
};
