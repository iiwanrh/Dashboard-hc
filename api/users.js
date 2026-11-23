// Kelola akun (khusus Super Admin): daftar, tambah, ubah nama/peran, reset password, hapus.
import bcrypt from 'bcryptjs';
import { query } from '../lib/db.js';
import { requireActive } from '../lib/auth.js';
import { USERNAME_RE, validatePassword } from '../lib/passwordRules.js';

const ROLES = ['admin', 'superadmin'];
const bad = (msg) => { const e = new Error(msg); e.status = 400; return e; };

async function otherSuperadmins(exceptId) {
  const { rows } = await query(`SELECT COUNT(*)::int AS n FROM users WHERE role = 'superadmin' AND id <> $1`, [exceptId]);
  return rows[0].n;
}

export default async function handler(req, res) {
  const me = await requireActive(req, res);
  if (!me) return;
  if (me.role !== 'superadmin') {
    res.status(403).json({ error: 'Hanya Super Admin yang dapat mengelola akun.' });
    return;
  }

  try {
    const m = req.method;
    const body = req.body || {};

    if (m === 'GET') {
      const { rows } = await query('SELECT id, username, nama, role, created_at FROM users ORDER BY role DESC, username');
      res.status(200).json({ users: rows.map((r) => ({ ...r, isMe: r.id === me.uid })) });
      return;
    }

    if (m === 'POST') {
      const username = String(body.username || '').trim();
      const nama = String(body.nama || '').trim() || username;
      const role = String(body.role || 'admin');
      if (!USERNAME_RE.test(username)) throw bad('Username 3-30 karakter: huruf, angka, titik, strip, atau garis bawah (tanpa spasi).');
      if (!ROLES.includes(role)) throw bad('Peran tidak valid.');
      const pwErr = validatePassword(body.password, username);
      if (pwErr) throw bad(pwErr);
      const dup = await query('SELECT 1 FROM users WHERE lower(username) = lower($1)', [username]);
      if (dup.rows.length) throw bad(`Username "${username}" sudah dipakai.`);
      const hash = await bcrypt.hash(String(body.password), 10);
      const { rows } = await query(
        'INSERT INTO users (username, password, nama, role) VALUES ($1,$2,$3,$4) RETURNING id',
        [username, hash, nama, role]
      );
      res.status(200).json({ ok: true, id: rows[0].id });
      return;
    }

    if (m === 'PUT') {
      const id = parseInt(body.id, 10) || 0;
      const { rows } = await query('SELECT id, username, role FROM users WHERE id = $1', [id]);
      const target = rows[0];
      if (!target) throw bad('Akun tidak ditemukan.');

      const sets = [], vals = [];
      if (body.nama !== undefined) {
        const nama = String(body.nama).trim();
        if (!nama) throw bad('Nama tidak boleh kosong.');
        vals.push(nama); sets.push(`nama = $${vals.length}`);
      }
      if (body.role !== undefined && body.role !== target.role) {
        if (!ROLES.includes(body.role)) throw bad('Peran tidak valid.');
        if (target.id === me.uid) throw bad('Anda tidak dapat mengubah peran akun Anda sendiri.');
        if (target.role === 'superadmin' && (await otherSuperadmins(target.id)) < 1) throw bad('Minimal harus ada satu Super Admin.');
        vals.push(body.role); sets.push(`role = $${vals.length}`);
      }
      if (body.password) {
        const pwErr = validatePassword(body.password, target.username);
        if (pwErr) throw bad(pwErr);
        vals.push(await bcrypt.hash(String(body.password), 10)); sets.push(`password = $${vals.length}`);
      }
      if (!sets.length) throw bad('Tidak ada perubahan.');
      vals.push(target.id);
      await query(`UPDATE users SET ${sets.join(', ')} WHERE id = $${vals.length}`, vals);
      res.status(200).json({ ok: true });
      return;
    }

    if (m === 'DELETE') {
      const id = parseInt(req.query.id, 10) || 0;
      const { rows } = await query('SELECT id, role FROM users WHERE id = $1', [id]);
      const target = rows[0];
      if (!target) throw bad('Akun tidak ditemukan.');
      if (target.id === me.uid) throw bad('Anda tidak dapat menghapus akun Anda sendiri.');
      if (target.role === 'superadmin' && (await otherSuperadmins(target.id)) < 1) throw bad('Minimal harus ada satu Super Admin.');
      await query('DELETE FROM users WHERE id = $1', [id]);
      res.status(200).json({ ok: true });
      return;
    }

    res.status(405).json({ error: 'Metode tidak didukung' });
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message });
  }
}
