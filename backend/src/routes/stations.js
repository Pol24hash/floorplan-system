import { Router } from 'express';
import { randomUUID } from 'crypto';
import { store } from '../services/store.js';
import { validateStation, validateRemark } from '../middleware/validate.js';

const r = Router();
const notFound = () => Object.assign(new Error('No station on this box.'), { status: 404 });

r.get('/', (_req, res) => res.json(store.read()));

r.put('/:boxId', validateStation, (req, res) => {
  const all = store.read();
  const { boxId } = req.params;
  all[boxId] = { remarks: [], ...all[boxId], ...req.station, boxId, updatedAt: new Date().toISOString() };
  store.write(all);
  res.json(all[boxId]);
});

r.delete('/:boxId', (req, res) => {
  const all = store.read();
  delete all[req.params.boxId];
  store.write(all);
  res.status(204).end();
});

r.post('/:boxId/remarks', validateRemark, (req, res, next) => {
  const all = store.read();
  const s = all[req.params.boxId];
  if (!s) return next(notFound());
  s.remarks.push({ id: randomUUID(), ...req.remark });
  store.write(all);
  res.status(201).json(s);
});

r.delete('/:boxId/remarks/:id', (req, res, next) => {
  const all = store.read();
  const s = all[req.params.boxId];
  if (!s) return next(notFound());
  s.remarks = s.remarks.filter((m) => m.id !== req.params.id);
  store.write(all);
  res.json(s);
});

export default r;
