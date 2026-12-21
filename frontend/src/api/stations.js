async function call(url, opts = {}) {
  const res = await fetch(`/api/stations${url}`, {
    headers: { 'Content-Type': 'application/json' }, ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

export const api = {
  list: () => call(''),
  save: (boxId, data) => call(`/${boxId}`, { method: 'PUT', body: data }),
  remove: (boxId) => call(`/${boxId}`, { method: 'DELETE' }),
  addRemark: (boxId, remark) => call(`/${boxId}/remarks`, { method: 'POST', body: remark }),
  deleteRemark: (boxId, id) => call(`/${boxId}/remarks/${id}`, { method: 'DELETE' }),
};
