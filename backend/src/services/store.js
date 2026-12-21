import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../data/stations.json');
const read = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return {}; } };
const write = (d) => fs.writeFileSync(FILE, JSON.stringify(d, null, 2));

export const store = { read, write };

const PFILE = path.join(path.dirname(FILE), 'projects.json');
export const projects = {
  read: () => { try { return JSON.parse(fs.readFileSync(PFILE, 'utf8')); } catch { return []; } },
  write: (d) => fs.writeFileSync(PFILE, JSON.stringify(d, null, 2)),
};
