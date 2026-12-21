export const projectsApi = {
  list: async () => (await fetch('/api/projects')).json(),
  add: async (name) => {
    const res = await fetch('/api/projects', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Could not add project.');
    return data;
  },
};
