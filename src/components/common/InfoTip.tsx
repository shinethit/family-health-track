import React, { useEffect, useRef, useState } from 'react';
import { Info } from 'lucide-react';

// Small Burmese explanations live behind this ⓘ button instead of inline
// under every heading/label (user rule 2026-12-14). Tap to open, tap again
// or tap outside to close. The panel is fixed-positioned and clamped inside
// the viewport so it is never clipped at 390px, wherever the button sits.
export const InfoTip: React.FC<{ text: React.ReactNode; label?: string }> = ({ text, label }) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 0, left: 8 });
  const ref = useRef<HTMLSpanElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!text) return null;
  return (
    <span ref={ref} className="relative inline-flex align-middle">
      <button
        ref={btnRef}
        type="button"
        aria-label={label || 'ရှင်းလင်းချက် ကြည့်ရန်'}
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!open && btnRef.current) {
            const r = btnRef.current.getBoundingClientRect();
            const width = Math.min(256, window.innerWidth - 16);
            setPos({
              top: r.bottom + 4,
              left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)),
            });
          }
          setOpen((v) => !v);
        }}
        className="inline-flex items-center justify-center w-6 h-6 rounded-full text-slate-400 hover:text-teal-600 dark:hover:text-teal-400 cursor-pointer shrink-0"
      >
        <Info className="w-4 h-4" />
      </button>
      {open && (
        <span
          role="note"
          style={{ top: pos.top, left: pos.left }}
          className="fixed z-50 block w-64 max-w-[calc(100vw-1rem)] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-3 text-xs font-normal leading-relaxed text-slate-600 dark:text-slate-300 whitespace-normal text-left"
        >
          {text}
        </span>
      )}
    </span>
  );
};

export default InfoTip;
