import { Router } from 'express';
import { projects } from '../services/store.js';

const r = Router();

r.get('/', (_req, res) => res.json(projects.read()));

r.post('/', (req, res, next) => {
  const name = String(req.body?.name ?? '').trim();
  if (!name) return next(Object.assign(new Error('Project name is required.'), { status: 400 }));
  const list = projects.read();
  if (!list.some((p) => p.toLowerCase() === name.toLowerCase())) {
    list.push(name);
    list.sort((a, b) => a.localeCompare(b));
    projects.write(list);
  }
  res.status(201).json(list);
});

export default r;
