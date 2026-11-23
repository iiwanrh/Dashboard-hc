// Ganti password milik sendiri (Admin maupun Super Admin).
import bcrypt from 'bcryptjs';
import { query } from '../../lib/db.js';
import { requireActive } from '../../lib/auth.js';
import { validatePassword } from '../../lib/passwordRules.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Metode tidak didukung' });
    return;
  }
  const me = await requireActive(req, res);
  if (!me) return;
  try {
    const { oldPassword, newPassword } = req.body || {};
    const { rows } = await query('SELECT password FROM users WHERE id = $1', [me.uid]);
    if (!rows[0] || !(await bcrypt.compare(String(oldPassword || ''), rows[0].password))) {
      throw new Error('Password lama salah.');
    }
    const err = validatePassword(newPassword, me.username);
    if (err) throw new Error(err);
    if (String(newPassword) === String(oldPassword)) throw new Error('Password baru harus berbeda dari password lama.');
    await query('UPDATE users SET password = $1 WHERE id = $2', [await bcrypt.hash(String(newPassword), 10), me.uid]);
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}
