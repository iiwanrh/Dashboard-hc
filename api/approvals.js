// Endpoint khusus Super Admin: menyetujui atau menolak pengajuan tambah/ubah/hapus
// data yang dibuat oleh akun "admin" (lihat api/data.js — admin tidak pernah menulis
// langsung ke tabel, hanya membuat baris "pending" di approval_requests).
// Daftar pengajuan sendiri sudah ikut dikirim lewat /api/data?t=all (field "approvals"),
// jadi file ini hanya menangani aksi approve/reject (POST).
//
// Dua bentuk permintaan:
//   • satu pengajuan : { id, action, note }
//   • massal         : { ids: [..], action, note }  → "Setujui semua" / "Tolak semua"
//     Setiap pengajuan diproses satu per satu dan langsung ditandai selesai, jadi bila
//     ada yang gagal / waktu habis, yang sudah berhasil tidak akan diterapkan dua kali.
import { query } from '../lib/db.js';
import { requireActive } from '../lib/auth.js';
import { sanitizeAdminData } from '../lib/statusRules.js';

const TABLES = ['pengaturan', 'karyawan', 'manpower', 'lowongan', 'funnel', 'onboarding', 'kehadiran', 'cuti', 'spd', 'honor', 'surat_tugas', 'lembur', 'lembur_status', 'memo', 'pelanggaran', 'sp'];
const MAX_BULK = 100; // batas per permintaan; klien mengirim bertahap bila lebih banyak

async function columnsOf(table, cache) {
  if (cache && cache[table]) return cache[table];
  const { rows } = await query(
    `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position`,
    [table]
  );
  const cols = rows.map((r) => r.column_name);
  if (cache) cache[table] = cols;
  return cols;
}

// Memproses SATU pengajuan (r = baris approval_requests yang masih pending).
async function processOne(r, action, note, session, cache) {
  if (!TABLES.includes(r.table_name)) throw new Error('Tabel tidak dikenal pada pengajuan ini');

  if (action === 'reject') {
    await query(
      `UPDATE approval_requests SET status='rejected', reviewed_by=$1, reviewed_at=now(), note=$2 WHERE id=$3`,
      [session.username, note || null, r.id]
    );
    return;
  }

  // action === 'approve' -> jalankan perubahan sebenarnya ke tabel aslinya sekarang
  const t = r.table_name, payload = r.payload || {};
  if (r.action === 'delete') {
    await query(`DELETE FROM "${t}" WHERE id = $1`, [r.record_id]);
  } else {
    const cols = await columnsOf(t, cache);
    // Jaga-jaga: status bisa saja sudah diputuskan Super Admin setelah pengajuan dibuat.
    const cur = r.action === 'update' && r.record_id
      ? (await query(`SELECT * FROM "${t}" WHERE id = $1`, [r.record_id])).rows[0]
      : null;
    const safe = sanitizeAdminData(t, payload, cur);
    const data = {};
    for (const c of cols) {
      if (c !== 'id' && Object.prototype.hasOwnProperty.call(safe, c)) data[c] = safe[c];
    }
    const keys = Object.keys(data);
    if (!keys.length) throw new Error('Pengajuan ini tidak memiliki data untuk disimpan');
    if (r.action === 'update' && r.record_id) {
      const set = keys.map((c, i) => `"${c}" = $${i + 1}`).join(', ');
      const values = keys.map((c) => data[c]);
      values.push(r.record_id);
      await query(`UPDATE "${t}" SET ${set} WHERE id = $${keys.length + 1}`, values);
    } else {
      const names = keys.map((c) => `"${c}"`).join(', ');
      const placeholders = keys.map((_, i) => `$${i + 1}`).join(', ');
      const values = keys.map((c) => data[c]);
      await query(`INSERT INTO "${t}" (${names}) VALUES (${placeholders})`, values);
    }
  }

  await query(
    `UPDATE approval_requests SET status='approved', reviewed_by=$1, reviewed_at=now(), note=$2 WHERE id=$3`,
    [session.username, note || null, r.id]
  );
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Metode tidak didukung' });
    return;
  }
  const session = await requireActive(req, res);
  if (!session) return;
  if ((session.role || 'admin') !== 'superadmin') {
    res.status(403).json({ error: 'Hanya Super Admin yang dapat menyetujui/menolak pengajuan.' });
    return;
  }

  try {
    const { id, ids, action, note } = req.body || {};
    if (action !== 'approve' && action !== 'reject') throw new Error('Aksi tidak dikenal');

    // ---------- massal ----------
    if (Array.isArray(ids)) {
      const list = [...new Set(ids.map((x) => parseInt(x, 10)).filter((x) => x > 0))];
      if (!list.length) throw new Error('Tidak ada pengajuan yang dipilih');
      if (list.length > MAX_BULK) throw new Error(`Maksimal ${MAX_BULK} pengajuan per permintaan`);
      // urut sesuai waktu pengajuan supaya urutan tambah → ubah → hapus tetap benar
      const { rows } = await query(
        `SELECT * FROM approval_requests WHERE id = ANY($1::int[]) AND status = 'pending' ORDER BY requested_at ASC, id ASC`,
        [list]
      );
      const cache = {};
      let done = 0;
      const errors = [];
      for (const r of rows) {
        try {
          await processOne(r, action, note, session, cache);
          done++;
        } catch (e) {
          errors.push(`#${r.id} (${r.table_name}): ${e.message}`);
        }
      }
      res.status(200).json({
        ok: true,
        status: action === 'approve' ? 'approved' : 'rejected',
        done,
        failed: errors.length,
        skipped: list.length - rows.length, // sudah diproses sebelumnya / tidak ditemukan
        errors: errors.slice(0, 5),
      });
      return;
    }

    // ---------- satu pengajuan ----------
    const reqId = parseInt(id, 10) || 0;
    if (!reqId) throw new Error('ID pengajuan tidak valid');

    const { rows } = await query('SELECT * FROM approval_requests WHERE id = $1', [reqId]);
    const r = rows[0];
    if (!r) throw new Error('Pengajuan tidak ditemukan');
    if (r.status !== 'pending') throw new Error('Pengajuan ini sudah diproses sebelumnya');

    await processOne(r, action, note, session, null);
    res.status(200).json({ ok: true, status: action === 'approve' ? 'approved' : 'rejected' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
