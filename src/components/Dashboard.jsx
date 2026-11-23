import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { animate, stagger } from 'animejs';
import {
  $$, esc, iso, S, P, DB, setDB, setSEL, setADMSORT, setAPVTAB, setX, setRole as setCoreRole,
  resetCharts, runChartQueue, exportTable, downloadTemplate, importKaryawan, importSummary, MENU_GROUPS,
} from '../core.js';
import { api, approvalAction, approvalBulk, setStatus, logout as apiLogout } from '../api.js';
import { toast } from '../toast.js';
import Header from './Header.jsx';
import RecordModal from './RecordModal.jsx';
import LoginModal from './LoginModal.jsx';
import ConfirmModal from './ConfirmModal.jsx';
import Toaster from './Toaster.jsx';
import RChart from './RChart.jsx';
import AkunPage from './AkunPage.jsx';
import ChangePasswordModal from './ChangePasswordModal.jsx';

// ─── konstanta ───────────────────────────────────────────────────────────────
// Halaman "Operasional" hanya untuk admin; "Approval" dan "Kelola Akun" hanya untuk
// Super Admin, dan Super Admin hanya boleh berada di Dashboard, Approval, atau Kelola Akun.
const ADMIN_ONLY_ROUTES = ['hc', 'dinas'];
const SUPERADMIN_ONLY_ROUTES = ['approvals', 'akun'];

const STATUS_COPY = {
  Pending: { title: 'Ubah status menjadi Pending?', msg: 'Pengajuan ditandai sedang diproses. Admin akan melihat status ini.', variant: 'warn', ok: '⏳ Ya, Pending' },
  Diterima: { title: 'Terima pengajuan manpower?', msg: 'Status menjadi Diterima dan tanggal keputusan terisi otomatis. Tampilan admin ikut berubah.', variant: 'approve', ok: '✔ Ya, terima' },
  Ditolak: { title: 'Tolak pengajuan manpower?', msg: 'Status menjadi Ditolak dan tanggal keputusan terisi otomatis. Tampilan admin ikut berubah.', variant: 'reject', ok: '✕ Ya, tolak' },
  Dibayar: { title: 'Tandai honor sudah dibayar?', msg: 'Status menjadi Dibayar dan tanggal dibayar terisi otomatis. Tampilan admin ikut berubah.', variant: 'approve', ok: '💰 Ya, sudah dibayar' },
};

// ─── animasi halaman (anime.js) ──────────────────────────────────────────────
function animatePage(root) {
  if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const els = [...root.querySelectorAll('.kpi, .card')].slice(0, 14);
  if (els.length) {
    animate(els, {
      opacity: [0, 1], translateY: [14, 0], delay: stagger(45), duration: 520, ease: 'outQuart',
      onComplete: () => els.forEach((e) => { e.style.opacity = ''; e.style.transform = ''; }),
    });
  }
  root.querySelectorAll('.kpi b').forEach((b) => {
    const t = b.textContent.trim();
    if (!/^\d+$/.test(t) || +t === 0) return;
    const o = { v: 0 };
    animate(o, { v: +t, duration: 900, ease: 'outExpo', onUpdate: () => { b.textContent = Math.round(o.v); } });
  });
}

// ─── aplikasi utama: dashboard tampil untuk SEMUA ORANG (mode pengunjung, read-only).
// Login membuka mode admin (ajukan tambah/ubah/hapus) atau Super Admin (dashboard +
// persetujuan + keputusan status). ───────────────────────────────────────────
export default function Dashboard({ role: initialRole, userName: initialUserName, onLoggedIn, onLoggedOut }) {
  // ── state ──
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [role, setRole] = useState(initialRole || 'visitor'); // 'visitor' | 'admin' | 'superadmin'
  const [userName, setUserName] = useState(initialUserName || '');
  const isAdmin = role !== 'visitor'; // tampilan detail (login)
  const canWrite = role === 'admin'; // hanya admin boleh mengajukan tambah/ubah/hapus
  const [showLogin, setShowLogin] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [dbVersion, setDbVersion] = useState(0);
  const [selState, setSelState] = useState(() => localStorage.getItem('hc_sel') || iso(new Date()));
  const [admSort, setAdmSortState] = useState('nama');
  const [apvTab, setApvTab] = useState('recruitment');
  const [theme, setTheme] = useState(() => localStorage.getItem('hc_theme') || 'light');
  const [modal, setModal] = useState(null); // {table,id,def} | null
  const [busy, setBusy] = useState('');
  const [html, setHtml] = useState('');
  const [slots, setSlots] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const mainRef = useRef(null);

  // ── routing ──
  const routeFromHash = (currentRole) => {
    const r = location.hash.slice(2);
    if (!P[r]) return 'dashboard';
    if (currentRole === 'superadmin') return (r === 'dashboard' || SUPERADMIN_ONLY_ROUTES.includes(r)) ? r : 'dashboard';
    if (SUPERADMIN_ONLY_ROUTES.includes(r)) return 'dashboard';
    if (ADMIN_ONLY_ROUTES.includes(r) && currentRole !== 'admin') return 'dashboard';
    return r;
  };
  const [route, setRoute] = useState(() => routeFromHash(initialRole || 'visitor'));

  // ── dialog konfirmasi: askConfirm() -> Promise (boolean; atau string|null bila ada input) ──
  const askConfirm = useCallback((message, opts = {}) => new Promise((resolve) => {
    setConfirmState({ message, ...opts, resolve });
  }), []);
  const closeConfirm = (result) => { confirmState?.resolve?.(result); setConfirmState(null); };

  // ── data ──
  const reload = useCallback(async () => {
    setDB(await api('all'));
    setDbVersion((v) => v + 1);
  }, []);

  // Endpoint ini publik (dibaca tanpa login) supaya pengunjung bisa melihat dashboard;
  // server menyaring isinya untuk pengunjung.
  useEffect(() => {
    (async () => {
      try { setDB(await api('all')); setLoaded(true); }
      catch (e) { setLoadError(e.message || 'Gagal memuat data'); }
    })();
  }, []);

  // ── efek: hash, role, tema ──
  useEffect(() => {
    const onHash = () => { setRoute(routeFromHash(role)); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  // role berubah (mis. logout di halaman khusus) -> pastikan tetap di halaman yang diizinkan
  useEffect(() => {
    const allowed = routeFromHash(role);
    if (allowed !== route) { location.hash = '#/' + allowed; setRoute(allowed); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  // tema harus jalan SEBELUM efek pembuatan halaman, supaya warna grafik ikut tema terbaru
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('hc_theme', theme);
  }, [theme]);

  // ── bangun halaman (string HTML dari P[...]) ──
  useEffect(() => {
    if (!loaded) return;
    setSEL(selState);
    setADMSORT(admSort);
    setAPVTAB(apvTab);
    setCoreRole(role);
    resetCharts();
    setX(S());
    setHtml((P[route] || P.dashboard)());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, route, dbVersion, selState, admSort, apvTab, theme, role]);

  // setelah HTML terpasang: chart Chart.js, slot chart React (shadcn), animasi
  useEffect(() => {
    runChartQueue();
    const root = mainRef.current;
    setSlots(root ? [...root.querySelectorAll('[data-rchart]')] : []);
    animatePage(root);
  }, [html]);

  // event 'change' elemen dari dangerouslySetInnerHTML dipasang manual di <main>
  const changeRef = useRef(null);
  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    const h = (e) => changeRef.current && changeRef.current(e);
    el.addEventListener('change', h);
    return () => el.removeEventListener('change', h);
  }, []);

  // ── auth ──
  function handleLoggedIn(name, r) {
    setRole(r || 'admin');
    setUserName(name || '');
    setShowLogin(false);
    onLoggedIn && onLoggedIn(name, r);
    toast.success('Berhasil masuk', `Selamat datang, ${name || 'pengguna'}.`);
  }

  async function doLogout() {
    const ok = await askConfirm('Anda akan keluar dari mode login dan kembali ke tampilan pengunjung.', { title: 'Keluar dari aplikasi?', variant: 'warn', confirmLabel: '🚪 Ya, keluar' });
    if (!ok) return;
    await apiLogout();
    setRole('visitor');
    setUserName('');
    onLoggedOut && onLoggedOut();
    toast.info('Anda telah keluar', 'Kembali ke tampilan pengunjung.');
  }

  // ── aksi di dalam halaman ──
  async function onMainClick(e) {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const { a, t, id, def, v } = b.dataset;

    // tombol tulis hanya untuk admin (lapisan kedua; server tetap menjaga)
    if (['add', 'edit', 'del', 'tpl'].includes(a) && !canWrite) return;

    if (a === 'add') return setModal({ table: t, id: null, def: JSON.parse(def || '{}') });
    if (a === 'edit') return setModal({ table: t, id });
    if (a === 'tpl') return downloadTemplate(t);
    if (a === 'export') return exportTable(b.closest('.card'), (t || 'data') + '_' + selState);

    if (a === 'del') {
      const ok = await askConfirm('Perubahan baru benar-benar berlaku setelah disetujui Super Admin.', { title: 'Ajukan penghapusan data ini?', variant: 'danger', confirmLabel: '🗑️ Ajukan Hapus' });
      if (!ok) return;
      try {
        await api(t, 'DELETE', null, id);
        await reload();
        toast.success('Pengajuan hapus terkirim', 'Menunggu persetujuan Super Admin.');
      } catch (x) { toast.error('Gagal mengajukan hapus', x.message); }
      return;
    }

    // ---- aksi khusus Super Admin ----
    if (role !== 'superadmin') return;

    if (a === 'tab') return setApvTab(v);

    if (a === 'setstatus') {
      const c = STATUS_COPY[v];
      if (!c || !(await askConfirm(c.msg, { title: c.title, variant: c.variant, confirmLabel: c.ok }))) return;
      try {
        await setStatus(t, id, v);
        await reload();
        toast.success('Status diperbarui', `Status kini "${v}". Tampilan admin ikut berubah.`);
      } catch (x) { toast.error('Gagal mengubah status', x.message); }
      return;
    }

    // ---- "Setujui semua" / "Tolak semua": semua pengajuan yang masih menunggu di menu (tab) ini ----
    if (a === 'approveall' || a === 'rejectall') {
      const grp = MENU_GROUPS.find((x) => x.id === v);
      const ids = (DB.approvals || []).filter((r) => r.status === 'pending' && grp && grp.tables.includes(r.table_name)).map((r) => r.id);
      if (!ids.length) { toast.info('Tidak ada pengajuan', 'Semua pengajuan di menu ini sudah diproses.'); return; }
      const label = grp.label.replace(/^\S+\s/, '');
      const approve = a === 'approveall';
      let note = '';
      if (approve) {
        if (!(await askConfirm(`${ids.length} pengajuan di menu ${label} akan langsung diterapkan ke database. Tindakan ini tidak dapat dibatalkan.`, { title: `Setujui semua (${ids.length}) pengajuan?`, variant: 'approve', confirmLabel: `✅ Ya, setujui ${ids.length}` }))) return;
      } else {
        note = await askConfirm(`${ids.length} pengajuan di menu ${label} akan ditolak. Data tidak diubah sama sekali.`, {
          title: `Tolak semua (${ids.length}) pengajuan?`, variant: 'reject', confirmLabel: `✕ Ya, tolak ${ids.length}`,
          input: { label: 'Alasan penolakan (opsional, berlaku untuk semuanya)', placeholder: 'Tulis alasan singkat…' },
        });
        if (note === null) return;
      }
      setBusy(`Memproses ${ids.length} pengajuan…`);
      try {
        const res = await approvalBulk(ids, approve ? 'approve' : 'reject', note, (n, tot) => setBusy(`Memproses pengajuan… ${n}/${tot}`));
        await reload();
        setBusy('');
        if (res.failed) toast.error(`${res.done} berhasil, ${res.failed} gagal`, res.errors[0] || 'Sebagian pengajuan tidak dapat diproses.');
        else toast.success(approve ? `${res.done} pengajuan disetujui` : `${res.done} pengajuan ditolak`, approve ? 'Perubahan sudah diterapkan.' : 'Data tidak diubah.');
      } catch (x) {
        await reload().catch(() => {});
        setBusy('');
        toast.error('Proses massal berhenti', `${x.message}${x.partial?.done ? ` — ${x.partial.done} pengajuan sudah berhasil diproses.` : ''}`);
      }
      return;
    }

    // ---- keputusan status massal: Manpower (Terima/Tolak semua) & Honor (Tandai semua dibayar) ----
    if (a === 'bulkstatus') {
      const rows = t === 'manpower' ? DB.manpower.filter((r) => r.status === 'Diajukan' || r.status === 'Pending')
        : t === 'honor' ? DB.honor.filter((r) => r.status === 'Diajukan') : [];
      if (!rows.length) { toast.info('Tidak ada data', 'Tidak ada yang menunggu keputusan.'); return; }
      const nama = t === 'manpower' ? 'pengajuan manpower' : 'honor';
      const c = STATUS_COPY[v];
      if (!c || !(await askConfirm(`${rows.length} ${nama} akan diubah menjadi "${v}" sekaligus; tanggal keputusan terisi otomatis.`, { title: `${c.ok.replace(/^\S+\s/, '')} untuk ${rows.length} data?`, variant: c.variant, confirmLabel: `${c.ok} (${rows.length})` }))) return;
      let ok = 0, fail = 0, firstErr = '';
      for (let i = 0; i < rows.length; i++) {
        setBusy(`Memproses… ${i + 1}/${rows.length}`);
        try { await setStatus(t, rows[i].id, v); ok++; } catch (x) { fail++; firstErr = firstErr || x.message; }
      }
      await reload();
      setBusy('');
      if (fail) toast.error(`${ok} berhasil, ${fail} gagal`, firstErr);
      else toast.success(`${ok} data diperbarui`, `Status kini "${v}". Tampilan admin ikut berubah.`);
      return;
    }

    if (a === 'approve' || a === 'reject') {
      let note = '';
      if (a === 'reject') {
        note = await askConfirm('Data tidak akan diubah sama sekali.', {
          title: 'Tolak pengajuan ini?', variant: 'reject', confirmLabel: '✕ Ya, tolak',
          input: { label: 'Alasan penolakan (opsional)', placeholder: 'Tulis alasan singkat…' },
        });
        if (note === null) return;
      } else if (!(await askConfirm('Perubahan akan langsung diterapkan ke database.', { title: 'Setujui pengajuan ini?', variant: 'approve', confirmLabel: '✅ Ya, setujui' }))) return;
      try {
        await approvalAction(id, a, note);
        await reload();
        if (a === 'approve') toast.success('Pengajuan disetujui', 'Perubahan sudah diterapkan.');
        else toast.info('Pengajuan ditolak', note || 'Data tidak diubah.');
      } catch (x) { toast.error('Gagal memproses pengajuan', x.message); }
    }
  }

  function onMainInput(e) {
    if (!e.target.matches('.q')) return;
    const val = e.target.value.toLowerCase();
    $$('tbody tr', e.target.closest('.card')).forEach((tr) => { tr.hidden = !tr.textContent.toLowerCase().includes(val); });
  }

  async function onMainChange(e) {
    if (e.target.id === 'admSortSel') { setAdmSortState(e.target.value); return; }
    if (e.target.id !== 'impFile' && e.target.id !== 'impKontrak') return;
    if (!canWrite) return;
    const f = e.target.files[0];
    const mode = e.target.id === 'impKontrak' ? 'kontrak' : 'karyawan';
    e.target.value = '';
    if (!f) return;
    setBusy('Mengimpor data…');
    let res = null;
    try {
      res = await importKaryawan(f, mode);
      if (res) await reload(); // data dimuat ulang -> tabel & grafik ikut berubah
    } catch (x) { toast.error('Impor gagal', x.message); }
    setBusy('');
    if (res) await askConfirm(importSummary(res), { title: 'Hasil impor', variant: 'info', confirmLabel: 'Tutup', hideCancel: true });
  }
  changeRef.current = onMainChange;

  // ── render ──
  const mainHtml = loadError
    ? `<div class="card"><h3>Gagal memuat data</h3><p>${esc(loadError)}</p><p>Pastikan variabel lingkungan <b>DATABASE_URL</b> sudah diatur dengan benar dan skema database (schema.sql) sudah dijalankan.</p></div>`
    : !loaded ? '<p class="empty">Memuat data…</p>' : html;
  const pendingCount = (DB.approvals || []).filter((r) => r.status === 'pending').length;

  return (
    <>
      <Header
        route={route} role={role} isAdmin={isAdmin} pendingCount={pendingCount} userName={userName} theme={theme}
        onToggleTheme={() => setTheme((x) => (x === 'dark' ? 'light' : 'dark'))}
        onLoginClick={() => setShowLogin(true)} onLogout={doLogout} onChangePassword={() => setShowPwd(true)}
        sel={selState} onSelChange={(val) => { localStorage.setItem('hc_sel', val); setSelState(val); }}
      />
      <main ref={mainRef} className="max-w-[1600px] mx-auto p-4 sm:p-6" onClick={onMainClick} onInput={onMainInput} dangerouslySetInnerHTML={{ __html: mainHtml }} />

      {route === 'akun' && role === 'superadmin' && <AkunPage askConfirm={askConfirm} />}

      {slots.map((el, i) => createPortal(<RChart kind={el.dataset.rchart} />, el, el.dataset.rchart + i))}

      {busy && (
        <div className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center">
          <div className="flex items-center gap-3 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-2xl px-6 py-4 shadow-2xl text-sm font-medium">
            <span className="spinner" />{busy}
          </div>
        </div>
      )}
      {canWrite && modal && (
        <RecordModal table={modal.table} id={modal.id} def={modal.def} onClose={() => setModal(null)} onSaved={async () => { setModal(null); await reload(); }} />
      )}
      <ConfirmModal
        state={confirmState}
        onConfirm={(val) => closeConfirm(confirmState?.input ? (val || '') : true)}
        onCancel={() => closeConfirm(confirmState?.input ? null : false)}
      />
      {showPwd && isAdmin && <ChangePasswordModal username={userName} onClose={() => setShowPwd(false)} />}
      {showLogin && <LoginModal onClose={() => setShowLogin(false)} onLoggedIn={handleLoggedIn} />}
      <Toaster />
    </>
  );
}
