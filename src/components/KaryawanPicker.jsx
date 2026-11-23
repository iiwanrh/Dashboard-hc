import { useMemo, useRef, useState, useEffect } from 'react';

// Pilih karyawan dengan kotak pencarian (untuk ratusan karyawan).
// Ketik sebagian NIK / nama / perusahaan / departemen → daftar menyempit.
// Keyboard: ↑ ↓ pilih, Enter pilih, Esc tutup.
const MAX_SHOWN = 50;

export default function KaryawanPicker({ value, onChange, options, className }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [hi, setHi] = useState(0);
  const boxRef = useRef(null);
  const listRef = useRef(null);

  const selected = options.find((k) => String(k.nik) === String(value));
  const labelOf = (k) => `${k.nik} — ${k.nama}`;
  const shownText = open ? q : selected ? labelOf(selected) : value || '';

  const matches = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = options.filter((k) => {
      if (!words.length) return true;
      const hay = `${k.nik} ${k.nama} ${k.perusahaan || ''} ${k.departemen || ''}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
    // NIK yang diawali kata kunci tampil lebih dulu
    const w0 = words[0];
    if (w0) list.sort((a, b) => (String(b.nik).toLowerCase().startsWith(w0) ? 1 : 0) - (String(a.nik).toLowerCase().startsWith(w0) ? 1 : 0));
    return list;
  }, [q, options]);

  useEffect(() => { setHi(0); }, [q, open]);
  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector('[data-hi="1"]');
    el?.scrollIntoView({ block: 'nearest' });
  }, [hi, open]);

  // klik di luar → tutup
  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);

  const pick = (k) => { onChange(String(k.nik)); setOpen(false); setQ(''); };
  const shown = matches.slice(0, MAX_SHOWN);

  function onKeyDown(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi((i) => Math.min(i + 1, shown.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') { if (open) { e.preventDefault(); if (shown[hi]) pick(shown[hi]); } }
    else if (e.key === 'Escape') { if (open) { e.preventDefault(); e.stopPropagation(); setOpen(false); setQ(''); } }
    else if (e.key === 'Tab') setOpen(false);
  }

  return (
    <div ref={boxRef} className="relative">
      <div className="relative">
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          autoComplete="off"
          placeholder="🔍 Cari NIK atau nama karyawan…"
          value={shownText}
          onFocus={(e) => { setOpen(true); setQ(''); e.target.select?.(); }}
          onClick={() => { if (!open) { setOpen(true); setQ(''); } }}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onKeyDown={onKeyDown}
          className={className + ' pr-8'}
        />
        {value && (
          <button
            type="button"
            title="Kosongkan pilihan"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => { onChange(''); setQ(''); }}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full text-xs leading-5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-600"
          >✕</button>
        )}
      </div>
      {open && (
        <ul
          ref={listRef}
          role="listbox"
          className="absolute z-20 left-0 right-0 mt-1 max-h-56 overflow-auto rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 shadow-xl text-sm text-slate-800 dark:text-slate-100"
        >
          {shown.length === 0 && <li className="px-3 py-2 text-slate-400">Karyawan tidak ditemukan</li>}
          {shown.map((k, i) => (
            <li
              key={k.id ?? k.nik}
              role="option"
              aria-selected={String(k.nik) === String(value)}
              data-hi={i === hi ? '1' : undefined}
              onMouseDown={(e) => { e.preventDefault(); pick(k); }}
              onMouseEnter={() => setHi(i)}
              className={'px-3 py-1.5 cursor-pointer flex items-baseline gap-2 ' + (i === hi ? 'bg-indigo-50 dark:bg-slate-600' : '')}
            >
              <span className="font-medium whitespace-nowrap">{k.nik}</span>
              <span className="truncate">{k.nama}</span>
              <span className="ml-auto text-[11px] text-slate-400 whitespace-nowrap">
                {[k.perusahaan, k.status === 'Resign' ? 'Resign' : ''].filter(Boolean).join(' · ')}
              </span>
            </li>
          ))}
          {matches.length > MAX_SHOWN && (
            <li className="px-3 py-1.5 text-[11px] text-slate-400 border-t border-slate-100 dark:border-slate-600">
              Menampilkan {MAX_SHOWN} dari {matches.length} — ketik lebih spesifik untuk mempersempit
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
