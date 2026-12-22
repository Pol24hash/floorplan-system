// One-time: copies data from backend/data/*.json into Supabase. Run once: npm run import
import 'dotenv/config';
import fs from 'fs';
import { supabase } from '../src/services/supabase.js';

const read = (f, d) => { try { return JSON.parse(fs.readFileSync(new URL(`../data/${f}`, import.meta.url))); } catch { return d; } };
const must = ({ error }) => { if (error) throw new Error(error.message); };

const stations = Object.values(read('stations.json', {}));
const projects = read('projects.json', []);

if (projects.length) must(await supabase.from('projects').upsert(projects.map((name) => ({ name })), { onConflict: 'name' }));
for (const s of stations) {
  must(await supabase.from('stations').upsert({ box_id: s.boxId, workstation_no: s.workstationNo, project: s.project || null, mac: s.mac, ip: s.ip, specs: s.specs }));
  if (s.remarks?.length) must(await supabase.from('remarks').insert(s.remarks.map((m) => ({ box_id: s.boxId, date: m.date, text: m.text }))));
}
console.log(`Imported ${stations.length} stations and ${projects.length} projects.`);
