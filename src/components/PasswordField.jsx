import { useState } from 'react';
import { generatePassword } from '../../lib/passwordRules.js';
import { inputCls, labelCls } from './ModalShell.jsx';

// Input password dengan tombol lihat/sembunyi dan (opsional) pembuat password acak.
export default function PasswordField({ label, value, onChange, autoComplete = 'new-password', generator = false, autoFocus = false }) {
  const [show, setShow] = useState(false);
  return (
    <label className={labelCls}>
      {label}
      <div className="flex gap-2">
        <input
          type={show ? 'text' : 'password'} value={value} autoComplete={autoComplete} autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value)} className={inputCls}
        />
        <button type="button" onClick={() => setShow((s) => !s)} title={show ? 'Sembunyikan' : 'Tampilkan'}
          className="px-3 rounded-lg border border-slate-200 dark:border-slate-600 text-sm hover:border-indigo-400">
          {show ? '🙈' : '👁'}
        </button>
        {generator && (
          <button type="button" onClick={() => { onChange(generatePassword()); setShow(true); }} title="Buat password acak"
            className="px-3 rounded-lg border border-slate-200 dark:border-slate-600 text-sm hover:border-indigo-400 whitespace-nowrap">
            🎲 Acak
          </button>
        )}
      </div>
    </label>
  );
}
