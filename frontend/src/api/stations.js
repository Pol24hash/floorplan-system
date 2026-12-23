import { http } from './http.js';

const call = (url, opts) => http(`/api/stations${url}`, opts);

export const api = {
  list: () => call(''),
  bulk: (ids, changes) => call('/bulk', { method: 'POST', body: { ids, changes } }),
  save: (boxId, data) => call(`/${boxId}`, { method: 'PUT', body: data }),
  remove: (boxId) => call(`/${boxId}`, { method: 'DELETE' }),
  addRemark: (boxId, remark) => call(`/${boxId}/remarks`, { method: 'POST', body: remark }),
  setRemarkStatus: (boxId, id, status) => call(`/${boxId}/remarks/${id}`, { method: 'PUT', body: { status } }),
  deleteRemark: (boxId, id) => call(`/${boxId}/remarks/${id}`, { method: 'DELETE' }),
};
