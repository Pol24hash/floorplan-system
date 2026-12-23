import { Router } from 'express';
import { supabase } from '../services/supabase.js';
import { wrap } from '../middleware/wrap.js';

const r = Router();

r.get('/', wrap(async (req, res) => {
  let q = supabase.from('history').select('id, at, username, box_id, action, details').order('at', { ascending: false })
    .limit(Math.min(Number(req.query.limit) || 100, 500));
  if (req.query.box) q = q.eq('box_id', String(req.query.box));
  const { data, error } = await q;
  if (error) throw new Error(`${error.message} (run supabase/v2.sql in the Supabase SQL Editor)`);
  res.json(data);
}));

export default r;
