import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from '../toast.js';

const STYLE = {
  success: { icon: '✅', bar: 'bg-emerald-500' },
  error: { icon: '⛔', bar: 'bg-red-500' },
  warn: { icon: '⚠️', bar: 'bg-amber-500' },
  info: { icon: 'ℹ️', bar: 'bg-indigo-500' },
};

export default function Toaster() {
  const [items, setItems] = useState([]);

  useEffect(() => toast.subscribe((t) => {
    setItems((l) => [...l, t]);
    setTimeout(() => setItems((l) => l.filter((x) => x.id !== t.id)), t.type === 'error' ? 6500 : 4500);
  }), []);

  const close = (id) => setItems((l) => l.filter((x) => x.id !== id));

  return (
    <div className="fixed top-4 right-4 z-[80] flex flex-col gap-3 w-[min(92vw,360px)] pointer-events-none">
      <AnimatePresence initial={false}>
        {items.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, x: 60, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 60, scale: 0.95, transition: { duration: 0.18 } }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="pointer-events-auto relative overflow-hidden flex gap-3 items-start rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-xl border border-slate-200 dark:border-slate-700 pl-5 pr-3 py-3"
          >
            <span className={'absolute left-0 top-0 bottom-0 w-1.5 ' + STYLE[t.type].bar} />
            <span className="text-xl leading-none mt-0.5">{STYLE[t.type].icon}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold">{t.title}</p>
              {t.message && <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5 whitespace-pre-line">{t.message}</p>}
            </div>
            <button type="button" onClick={() => close(t.id)} aria-label="Tutup" className="w-6 h-6 rounded-full text-xs text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700">✕</button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
