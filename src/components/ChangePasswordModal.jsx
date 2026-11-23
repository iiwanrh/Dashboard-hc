import { useState } from 'react';
import { changePassword } from '../api.js';
import { toast } from '../toast.js';
import { validatePassword } from '../../lib/passwordRules.js';
import ModalShell, { btnGhost, btnPrimary } from './ModalShell.jsx';
import PasswordField from './PasswordField.jsx';

// Ganti password milik sendiri (Admin maupun Super Admin) — dibuka dari ikon 🔒 di header.
export default function ChangePasswordModal({ username, onClose }) {
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr('');
    const v = validatePassword(newPw, username);
    if (v) return setErr(v);
    if (newPw !== confirm) return setErr('Konfirmasi password baru tidak sama.');
    setBusy(true);
    try {
      await changePassword(oldPw, newPw);
      toast.success('Password diganti', 'Gunakan password baru saat login berikutnya.');
      onClose();
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  }

  return (
    <ModalShell title="Ganti Password" onClose={onClose} onSubmit={submit}>
      {err && <div className="bg-red-50 text-red-700 text-sm rounded-lg px-3 py-2 mb-3">{err}</div>}
      <div className="flex flex-col gap-3">
        <PasswordField label="Password lama" value={oldPw} onChange={setOldPw} autoComplete="current-password" autoFocus />
        <PasswordField label="Password baru" value={newPw} onChange={setNewPw} />
        <PasswordField label="Ulangi password baru" value={confirm} onChange={setConfirm} />
        <p className="text-[11px] text-slate-400">Minimal 8 karakter, mengandung huruf dan angka.</p>
      </div>
      <div className="flex justify-end gap-2 mt-5">
        <button type="button" onClick={onClose} className={btnGhost}>Batal</button>
        <button type="submit" disabled={busy} className={btnPrimary}>{busy ? 'Menyimpan…' : 'Simpan Password'}</button>
      </div>
    </ModalShell>
  );
}
