import { useEffect } from 'react';
import { motion } from 'motion/react';

// Kerangka modal bersama (overlay + kartu beranimasi). Tutup lewat klik luar atau tombol Esc.
export default function ModalShell({ title, onClose, onSubmit, maxW = 'max-w-md', children }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const Tag = onSubmit ? motion.form : motion.div;
  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <Tag
        onSubmit={onSubmit}
        initial={{ opacity: 0, scale: 0.95, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        className={'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-2xl p-6 w-full max-h-[90vh] overflow-auto shadow-2xl ' + maxW}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Tutup" className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 text-sm">✕</button>
        </div>
        {children}
      </Tag>
    </motion.div>
  );
}

export const inputCls = 'w-full border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-60 disabled:cursor-not-allowed';
export const labelCls = 'flex flex-col gap-1 text-xs text-slate-500 dark:text-slate-300';
export const btnGhost = 'px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-600 text-sm hover:border-indigo-400';
export const btnPrimary = 'px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-60';
