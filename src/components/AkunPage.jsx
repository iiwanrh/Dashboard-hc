import { useState, useEffect, useCallback } from 'react';
import { listUsers, createUser, updateUser, deleteUser } from '../api.js';
import { toast } from '../toast.js';
import { USERNAME_RE, validatePassword } from '../../lib/passwordRules.js';
import ModalShell, { inputCls, labelCls, btnGhost, btnPrimary } from './ModalShell.jsx';
import PasswordField from './PasswordField.jsx';

const ROLE_LABEL = { admin: 'Admin', superadmin: 'Super Admin' };
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

// Panel hasil: menampilkan username + password SEKALI agar bisa disalin dan diberikan ke pemilik akun.
function CredentialDone({ title, username, password, onClose }) {
  const copy = async () => {
    try { await navigator.clipboard.writeText(`Username: ${username}\nPassword: ${password}`); toast.info('Disalin', 'Username dan password ada di clipboard.'); }
    catch { toast.warn('Gagal menyalin', 'Salin manual dari kotak di atas.'); }
  };
  return (
    <ModalShell title={title} onClose={onClose}>
      <p className="text-sm text-slate-500 dark:text-slate-300 mb-3">Simpan dan berikan ke pemilik akun lewat jalur yang aman. Password <b>tidak akan ditampilkan lagi</b> setelah jendela ini ditutup.</p>
      <div className="rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-700 p-4 font-mono text-sm select-all">
        <div>Username: <b>{username}</b></div>
        <div>Password: <b>{password}</b></div>
      </div>
      <div className="flex justify-end gap-2 mt-5">
        <button type="button" onClick={copy} className={btnGhost}>📋 Salin</button>
        <button type="button" onClick={onClose} className={btnPrimary}>Selesai</button>
      </div>
    </ModalShell>
  );
}

// Tambah akun baru / ubah nama & peran akun yang ada.
function AccountModal({ user, onClose, onSaved }) {
  const edit = !!user;
  const [username, setUsername] = useState(user?.username || '');
  const [nama, setNama] = useState(user?.nama || '');
  const [role, setRole] = useState(user?.role || 'admin');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setErr('');
    if (!edit) {
      if (!USERNAME_RE.test(username.trim())) return setErr('Username 3-30 karakter: huruf, angka, titik, strip, atau garis bawah (tanpa spasi).');
      const v = validatePassword(password, username.trim());
      if (v) return setErr(v);
    }
    if (!nama.trim()) return setErr('Nama wajib diisi.');
    setBusy(true);
    try {
      if (edit) {
        await updateUser({ id: user.id, nama: nama.trim(), role });
        toast.success('Akun diperbarui', `Data "${user.username}" tersimpan.`);
        await onSaved();
        onClose();
      } else {
        await createUser({ username: username.trim(), nama: nama.trim(), role, password });
        await onSaved();
        setDone({ username: username.trim(), password });
      }
    } catch (x) {
      setErr(x.message);
    }
    setBusy(false);
  }

  if (done) return <CredentialDone title="Akun berhasil dibuat" username={done.username} password={done.password} onClose={onClose} />;

  return (
    <ModalShell title={edit ? `Ubah Akun — ${user.username}` : 'Tambah Akun Baru'} onClose={onClose} onSubmit={submit}>
      {err && <div className="bg-red-50 text-red-700 text-sm rounded-lg px-3 py-2 mb-3">{err}</div>}
      <div className="flex flex-col gap-3">
        <label className={labelCls}>
          Username (untuk login)
          <input type="text" value={username} disabled={edit} autoFocus={!edit} onChange={(e) => setUsername(e.target.value)} className={inputCls} placeholder="contoh: rina.hc" />
        </label>
        <label className={labelCls}>
          Nama yang tampil
          <input type="text" value={nama} onChange={(e) => setNama(e.target.value)} className={inputCls} placeholder="contoh: Rina (Staf HC)" />
        </label>
        <label className={labelCls}>
          Peran
          <select value={role} onChange={(e) => setRole(e.target.value)} disabled={user?.isMe} className={inputCls}>
            <option value="admin">Admin — mengisi dan mengajukan data</option>
            <option value="superadmin">Super Admin — menyetujui dan memutuskan status</option>
          </select>
          {user?.isMe && <span className="text-[11px] text-amber-600 dark:text-amber-400">Peran akun Anda sendiri tidak dapat diubah.</span>}
        </label>
        {!edit && <PasswordField label="Password awal" value={password} onChange={setPassword} generator />}
        {!edit && <p className="text-[11px] text-slate-400">Minimal 8 karakter, mengandung huruf dan angka. Klik 🎲 Acak untuk membuat otomatis.</p>}
      </div>
      <div className="flex justify-end gap-2 mt-5">
        <button type="button" onClick={onClose} className={btnGhost}>Batal</button>
        <button type="submit" disabled={busy} className={btnPrimary}>{busy ? 'Menyimpan…' : edit ? 'Simpan' : 'Buat Akun'}</button>
      </div>
    </ModalShell>
  );
}

// Reset password akun lain.
function ResetModal({ user, onClose }) {
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setErr('');
    const v = validatePassword(password, user.username);
    if (v) return setErr(v);
    setBusy(true);
    try {
      await updateUser({ id: user.id, password });
      setDone(password);
    } catch (x) { setErr(x.message); }
    setBusy(false);
  }

  if (done) return <CredentialDone title="Password berhasil direset" username={user.username} password={done} onClose={onClose} />;

  return (
    <ModalShell title={`Reset Password — ${user.username}`} onClose={onClose} onSubmit={submit}>
      {err && <div className="bg-red-50 text-red-700 text-sm rounded-lg px-3 py-2 mb-3">{err}</div>}
      <PasswordField label="Password baru" value={password} onChange={setPassword} generator autoFocus />
      <p className="text-[11px] text-slate-400 mt-2">Minimal 8 karakter, mengandung huruf dan angka. Sesi login lama pemilik akun tetap berlaku sampai ia keluar.</p>
      <div className="flex justify-end gap-2 mt-5">
        <button type="button" onClick={onClose} className={btnGhost}>Batal</button>
        <button type="submit" disabled={busy} className={btnPrimary}>{busy ? 'Menyimpan…' : 'Reset Password'}</button>
      </div>
    </ModalShell>
  );
}

// ---------- halaman Kelola Akun (khusus Super Admin) ----------
export default function AkunPage({ askConfirm }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // {type:'add'} | {type:'edit',user} | {type:'reset',user}

  const load = useCallback(async () => {
    try { setUsers((await listUsers()).users); setError(''); }
    catch (e) { setError(e.message); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function remove(u) {
    const ok = await askConfirm(`Akun "${u.username}" (${u.nama}) akan dihapus dan tidak bisa login lagi. Data yang pernah diajukan tetap tersimpan.`, { title: 'Hapus akun ini?', variant: 'danger', confirmLabel: '🗑️ Ya, hapus' });
    if (!ok) return;
    try { await deleteUser(u.id); await load(); toast.success('Akun dihapus', `"${u.username}" sudah tidak dapat login.`); }
    catch (e) { toast.error('Gagal menghapus akun', e.message); }
  }

  const nAdmin = users.filter((u) => u.role === 'admin').length;
  const nSuper = users.filter((u) => u.role === 'superadmin').length;

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 pb-10">
      <div className="kpis">
        <div className="kpi k1"><small>Total akun</small><b>{users.length}</b><span>terdaftar</span></div>
        <div className="kpi k5"><small>Super Admin</small><b>{nSuper}</b><span>penyetuju</span></div>
        <div className="kpi k3"><small>Admin</small><b>{nAdmin}</b><span>pengisi data</span></div>
      </div>

      <div className="card">
        <div className="ch">
          <h3>Daftar Akun</h3>
          <button type="button" className="btn p" onClick={() => setModal({ type: 'add' })}>+ Tambah Akun</button>
        </div>
        {error && <div className="bg-red-50 text-red-700 text-sm rounded-lg px-3 py-2 mb-3">{error}</div>}
        <div className="tw">
          <table>
            <thead><tr><th>Username</th><th>Nama</th><th>Peran</th><th>Dibuat</th><th>Aksi</th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={5} className="empty">Memuat…</td></tr>}
              {!loading && !users.length && <tr><td colSpan={5} className="empty">Belum ada akun</td></tr>}
              {users.map((u) => (
                <tr key={u.id}>
                  <td><b>{u.username}</b>{u.isMe && <span className="bd in" style={{ marginLeft: 8 }}>Anda</span>}</td>
                  <td>{u.nama}</td>
                  <td><span className={'bd ' + (u.role === 'superadmin' ? 'in' : 'ok')}>{ROLE_LABEL[u.role] || u.role}</span></td>
                  <td>{fmtDate(u.created_at)}</td>
                  <td>
                    <div className="act">
                      <button type="button" className="btn sm" onClick={() => setModal({ type: 'edit', user: u })}>✏️ Ubah</button>
                      <button type="button" className="btn sm" onClick={() => setModal({ type: 'reset', user: u })}>🔑 Reset Password</button>
                      {!u.isMe && <button type="button" className="btn sm dg" onClick={() => remove(u)}>🗑️ Hapus</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted" style={{ marginTop: 10 }}>Untuk mengganti password Anda sendiri, klik ikon 🔒 di header.</p>
      </div>

      {modal?.type === 'add' && <AccountModal onClose={() => setModal(null)} onSaved={load} />}
      {modal?.type === 'edit' && <AccountModal user={modal.user} onClose={() => setModal(null)} onSaved={load} />}
      {modal?.type === 'reset' && <ResetModal user={modal.user} onClose={() => setModal(null)} />}
    </div>
  );
}
