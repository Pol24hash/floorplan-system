import express from 'express';
import cors from 'cors';
import stations from './routes/stations.js';
import projects from './routes/projects.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/stations', stations);
app.use('/api/projects', projects);
app.use((err, _req, res, _next) => res.status(err.status || 500).json({ error: err.message }));
app.listen(4000, () => console.log('API running on http://localhost:4000'));
