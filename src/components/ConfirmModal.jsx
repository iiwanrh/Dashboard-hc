import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

// Pengganti confirm()/prompt() bawaan browser. Dipakai lewat askConfirm() di Dashboard.jsx.
// state: { title, message, variant, confirmLabel, cancelLabel, hideCancel, input:{label,placeholder} }
const ICONS = { danger: '🗑️', warn: '⚠️', approve: '✅', reject: '✕', info: 'ℹ️' };
const TONE = {
  danger: { bg: 'from-red-100 to-red-200', btn: 'bg-red-500 hover:bg-red-600' },
  reject: { bg: 'from-red-100 to-red-200', btn: 'bg-red-500 hover:bg-red-600' },
  approve: { bg: 'from-emerald-100 to-emerald-200', btn: 'bg-emerald-500 hover:bg-emerald-600' },
  warn: { bg: 'from-amber-100 to-amber-200', btn: 'bg-indigo-600 hover:bg-indigo-700' },
  info: { bg: 'from-indigo-100 to-indigo-200', btn: 'bg-indigo-600 hover:bg-indigo-700' },
};

export default function ConfirmModal({ state, onConfirm, onCancel }) {
  const okRef = useRef(null);
  const [text, setText] = useState('');
  const textRef = useRef('');
  textRef.current = text;

  useEffect(() => {
    if (!state) return;
    setText('');
    if (!state.input) okRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel();
      if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') onConfirm(textRef.current);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const variant = state?.variant || 'warn';
  const tone = TONE[variant] || TONE.warn;

  return (
    <AnimatePresence>
      {state && (
        <motion.div
          key="ov"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-[2px]"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}
        >
          <motion.div
            role="dialog" aria-modal="true"
            className="w-full max-w-sm overflow-hidden rounded-2xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-2xl"
            initial={{ opacity: 0, scale: 0.9, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8, transition: { duration: 0.14 } }}
            transition={{ type: 'spring', stiffness: 460, damping: 30 }}
          >
            <div className="px-6 pt-7 pb-4 text-center">
              <motion.div
                initial={{ scale: 0.4, rotate: -12 }} animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 18, delay: 0.08 }}
                className={'mx-auto mb-4 w-14 h-14 rounded-full flex items-center justify-center text-2xl bg-gradient-to-br ' + tone.bg}
              >{ICONS[variant] || ICONS.warn}</motion.div>
              {state.title && <h3 className="text-[17px] font-bold mb-1.5">{state.title}</h3>}
              <p className="text-sm text-slate-500 dark:text-slate-300 leading-relaxed whitespace-pre-line">{state.message}</p>
              {state.input && (
                <label className="block text-left mt-4 text-xs text-slate-500 dark:text-slate-300">
                  {state.input.label}
                  <textarea
                    autoFocus rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={state.input.placeholder}
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </label>
              )}
            </div>
            <div className="flex gap-2.5 px-5 pb-5">
              {!state.hideCancel && (
                <button type="button" onClick={onCancel} className="flex-1 py-2.5 rounded-lg text-sm font-semibold border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                  {state.cancelLabel || 'Batal'}
                </button>
              )}
              <button ref={okRef} type="button" onClick={() => onConfirm(text)} className={'flex-1 py-2.5 rounded-lg text-sm font-bold text-white shadow-md transition active:scale-95 ' + tone.btn}>
                {state.confirmLabel || 'Ya, lanjutkan'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
