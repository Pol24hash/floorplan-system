import express from 'express';
import cors from 'cors';
import stations from './routes/stations.js';
import projects from './routes/projects.js';
import boxes from './routes/boxes.js';
import options from './routes/options.js';
import zones from './routes/zones.js';
import { requireCode } from './middleware/auth.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api', requireCode);
app.get('/api/check', (_req, res) => res.json({ ok: true }));
app.use('/api/stations', stations);
app.use('/api/projects', projects);
app.use('/api/boxes', boxes);
app.use('/api/options', options);
app.use('/api/zones', zones);
app.use((err, _req, res, _next) => res.status(err.status || 500).json({ error: err.message }));

export default app;
