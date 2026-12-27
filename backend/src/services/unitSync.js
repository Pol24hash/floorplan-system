import { supabase } from './supabase.js';

// Called after a workstation is saved on the floor plan. The workstation's MAC address is what
// links it to a system unit, so a MAC (and serial number) entered there appears in the units list.
export async function syncUnit(before, after) {
  try {
    if (!after.mac) return;
    const now = new Date().toISOString();
    const serial = (after.serialNo || '').trim().toUpperCase() || null;
    const find = async (col, val) => (await supabase.from('units').select('*').eq(col, val).maybeSingle()).data;

    let unit = await find('mac', after.mac);
    // the MAC was corrected on the floor plan: move the automatic unit to the new MAC instead of adding another
    if (!unit && before?.mac && before.mac !== after.mac) {
      const old = await find('mac', before.mac);
      if (old?.auto) unit = (await supabase.from('units').update({ mac: after.mac, updated_at: now }).eq('id', old.id).select('*').single()).data;
    }
    // a stock unit with the same serial number but no MAC yet gets this MAC
    if (!unit && serial) {
      const stock = (await supabase.from('units').select('*').eq('serial_no', serial).is('mac', null).maybeSingle()).data;
      if (stock) unit = (await supabase.from('units').update({ mac: after.mac, updated_at: now }).eq('id', stock.id).select('*').single()).data;
    }
    if (!unit) {
      const res = await supabase.from('units').insert({ mac: after.mac, serial_no: serial, auto: true });
      if (res.error?.code === '23505') await supabase.from('units').insert({ mac: after.mac, serial_no: null, auto: true });
      return;
    }
    // the serial number typed on the floor plan is copied to the unit
    if (serial && unit.serial_no !== serial) await supabase.from('units').update({ serial_no: serial, updated_at: now }).eq('id', unit.id);
  } catch { /* saving the workstation must never fail because of the inventory */ }
}
