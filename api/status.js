// Keputusan status oleh Super Admin (Manpower: Pending/Diterima/Ditolak, Honor: Dibayar).
// Langsung mengubah tabel aslinya, sehingga tampilan admin ikut berubah.
import { query } from '../lib/db.js';
import { requireActive } from '../lib/auth.js';
import { STATUS_RULES } from '../lib/statusRules.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Metode tidak didukung' });
  const session = await requireActive(req, res);
  if (!session) return;
  if ((session.role || 'admin') !== 'superadmin') {
    return res.status(403).json({ error: 'Hanya Super Admin yang dapat memutuskan status ini.' });
  }
  try {
    const { table, id, status } = req.body || {};
    const rule = STATUS_RULES[table];
    if (!rule) throw new Error('Tabel ini tidak memiliki status yang dapat diputuskan');
    const rid = parseInt(id, 10) || 0;
    if (!rid) throw new Error('ID data tidak valid');
    if (!rule.superValues.includes(status)) throw new Error('Status tidak valid untuk Super Admin');

    const { rows } = await query(`SELECT status FROM "${table}" WHERE id = $1`, [rid]);
    const cur = rows[0];
    if (!cur) throw new Error('Data tidak ditemukan');
    if (cur.status === status) throw new Error(`Status sudah "${status}"`);
    if (rule.superFrom && !rule.superFrom.includes(cur.status)) {
      throw new Error(`Status saat ini "${cur.status}". Harus berstatus ${rule.superFrom.join('/')} lebih dulu.`);
    }
    if (table === 'manpower' && ['Diterima', 'Ditolak'].includes(cur.status)) {
      throw new Error('Pengajuan ini sudah final dan tidak dapat diubah lagi.');
    }

    const dateExpr = rule.finalValues.includes(status)
      ? `(now() AT TIME ZONE 'Asia/Jakarta')::date`
      : 'NULL';
    await query(
      `UPDATE "${table}" SET status = $1, "${rule.dateField}" = ${dateExpr} WHERE id = $2`,
      [status, rid]
    );
    res.status(200).json({ ok: true, status });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
