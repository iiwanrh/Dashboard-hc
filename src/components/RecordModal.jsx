import { useState } from 'react';
import { motion } from 'motion/react';
import { T, DB } from '../core.js';
import { api } from '../api.js';
import { toast } from '../toast.js';
import { STATUS_RULES, isSuperStatus } from '../../lib/statusRules.js';
import KaryawanPicker from './KaryawanPicker.jsx';

// ---------- modal tambah / ubah data (form React, controlled input) ----------
export default function RecordModal({ table, id, def, onClose, onSaved }) {
  const rule = STATUS_RULES[table];
  const base = id ? (DB[table].find((x) => x.id == id) || {}) : (def || {});
  // Status sudah diputuskan Super Admin -> admin hanya bisa melihat.
  const locked = !!(rule && id && isSuperStatus(table, base.status));
  // Kolom tanggal keputusan / dibayar diisi otomatis server, jadi tidak ditampilkan.
  const fields = T[table].filter((f) => !(rule && f.k === rule.dateField));

  const [values, setValues] = useState(() => {
    const v = {};
    fields.forEach((f) => { v[f.k] = base[f.k] ?? ''; });
    if (rule && !id && !rule.adminValues.includes(v.status)) v.status = rule.defaultValue;
    return v;
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const set = (k, v) => setValues((s) => ({ ...s, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErr('');
    try {
      const payload = { ...values };
      if (locked) delete payload.status;
      await api(table, 'POST', payload, id);
      await onSaved();
      toast.success(`Pengajuan ${id ? 'ubah' : 'tambah'} data terkirim`, 'Menunggu persetujuan Super Admin.');
    } catch (x) {
      setErr(x.message);
      setSaving(false);
    }
  }

  const cls = 'w-full border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-60 disabled:cursor-not-allowed';

  function Field(f) {
    const v = values[f.k];
    const isStatus = rule && f.k === 'status';
    if (isStatus && locked) {
      return (
        <>
          <input type="text" value={v} disabled className={cls} />
          <span className="text-[11px] text-amber-600 dark:text-amber-400">Diputuskan Super Admin — tidak dapat diubah admin.</span>
        </>
      );
    }
    // Pilih karyawan: kotak pencarian NIK / nama (daftar bisa mencapai ratusan karyawan)
    if (f.ty === 'k') {
      return <KaryawanPicker value={v} onChange={(nik) => set(f.k, nik)} options={DB.karyawan} className={cls} />;
    }
    if ('sbk'.includes(f.ty)) {
      let opts = f.o.map((x) => [x, x]);
      if (isStatus) opts = rule.adminValues.map((x) => [x, x]);
      return (
        <>
          <select value={v} onChange={(e) => set(f.k, e.target.value)} className={cls}>
            {!isStatus && <option value="">—</option>}
            {opts.map(([a, b]) => <option key={a} value={a}>{b}</option>)}
          </select>
          {isStatus && <span className="text-[11px] text-slate-400">Status lanjutan ditetapkan oleh Super Admin.</span>}
        </>
      );
    }
    const type = { d: 'date', m: 'time', n: 'number' }[f.ty] || 'text';
    return <input type={type} step={f.ty === 'n' ? 'any' : undefined} value={v} onChange={(e) => set(f.k, e.target.value)} className={cls} />;
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, scale: 0.95, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-auto shadow-2xl"
      >
        <h3 className="text-lg font-semibold mb-4">{id ? 'Ubah' : 'Tambah'} data</h3>
        {err && <div className="bg-red-50 text-red-700 text-sm rounded-lg px-3 py-2 mb-3">{err}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {fields.map((f) => {
            // kolom pilih-karyawan memakai <div> (bukan <label>) agar klik pada daftar hasil pencarian tidak diteruskan ke input
            const Wrap = f.ty === 'k' ? 'div' : 'label';
            return (
              <Wrap key={f.k} className="flex flex-col gap-1 text-xs text-slate-500 dark:text-slate-300">
                {f.l}
                {Field(f)}
              </Wrap>
            );
          })}
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-600 text-sm hover:border-indigo-400">Batal</button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-60">
            {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}
