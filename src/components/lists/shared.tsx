import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { DIFFICULTY_STYLES } from '../discuss/shared';

export interface ProblemCard {
  _id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  serialNumber?: number;
  tags?: string[];
  acceptanceRate?: number;
  solved?: boolean;
}

export const authHeader = (token: string | null | undefined) => ({ headers: { Authorization: `Bearer ${token ?? ''}` } });

export const errMsg = (e: unknown, fallback = 'Something went wrong') => {
  const m = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
  return m || fallback;
};

export const DifficultyPill: React.FC<{ difficulty: string }> = ({ difficulty }) => (
  <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${DIFFICULTY_STYLES[difficulty] || ''}`}>
    {difficulty}
  </span>
);

export const ProgressBar: React.FC<{ value: number; total: number; label?: string }> = ({ value, total, label }) => {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={value} aria-label={label || 'Progress'}
      className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-white/10">
      <div className="h-full rounded-full bg-gradient-to-r from-gold-300 to-gold-600 transition-all duration-500" style={{ width: `${pct}%` }} />
    </div>
  );
};

export const ProgressRing: React.FC<{ percent: number; size?: number; stroke?: number; children?: React.ReactNode }> = ({ percent, size = 64, stroke = 6, children }) => {
  const r = (size - stroke) / 2; const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${percent}% complete`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-gray-200 dark:stroke-white/10" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" stroke="#F5C518"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, percent) / 100)} style={{ transition: 'stroke-dashoffset .6s ease' }} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-gray-900 dark:text-white">{children ?? `${percent}%`}</div>
    </div>
  );
};

export const SolvedMark: React.FC<{ solved?: boolean }> = ({ solved }) => (
  <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full border ${solved ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'border-gray-300 dark:border-white/15 text-transparent'}`}
    aria-label={solved ? 'Solved' : 'Not solved'} role="img">
    <Check className="h-3 w-3" />
  </span>
);

/** One problem line used by lists and study plans. */
export const ProblemRow: React.FC<{ p: ProblemCard; action?: React.ReactNode; dragProps?: React.HTMLAttributes<HTMLDivElement> }> = ({ p, action, dragProps }) => (
  <div {...dragProps} className="group flex items-center gap-3 px-3 sm:px-4 py-3 hover:bg-gold-400/5 transition-colors">
    <SolvedMark solved={p.solved} />
    <Link to={`/problems/${p._id}`} className="min-w-0 flex-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">
      <div className="truncate text-sm font-medium text-gray-900 dark:text-gray-100 group-hover:text-gold-700 dark:group-hover:text-gold-300">
        {p.serialNumber ? <span className="mr-2 text-gray-400 tabular-nums">{p.serialNumber}.</span> : null}{p.title}
      </div>
      {p.tags?.length ? <div className="mt-0.5 hidden sm:block truncate text-xs text-gray-500 dark:text-gray-400">{p.tags.slice(0, 4).join(' · ')}</div> : null}
    </Link>
    {typeof p.acceptanceRate === 'number' && p.acceptanceRate > 0 ? <span className="hidden md:inline text-xs tabular-nums text-gray-500 dark:text-gray-400 w-12 text-right">{Math.round(p.acceptanceRate)}%</span> : null}
    <DifficultyPill difficulty={p.difficulty} />
    {action}
  </div>
);

/** Minimal accessible modal. */
export const Modal: React.FC<{ open: boolean; onClose: () => void; title: string; children: React.ReactNode }> = ({ open, onClose, title, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const t = setTimeout(() => ref.current?.querySelector<HTMLElement>('input,textarea,button')?.focus(), 30);
    return () => { document.removeEventListener('keydown', onKey); clearTimeout(t); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4" role="presentation">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title}
        className="relative w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-gray-200 dark:border-gold-400/20 bg-white dark:bg-ink-900 p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"><X className="h-4 w-4" /></button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const inputCls = 'w-full rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-ink-950 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400';
export const ghostBtn = 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 dark:border-white/15 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 disabled:opacity-50';
export const goldBtn = 'btn-gold inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-ink-950 disabled:opacity-50';

export const PageShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="relative min-h-screen bg-gradient-to-b from-gold-50/60 via-transparent to-transparent dark:from-gold-400/[0.06]">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</div>
  </div>
);

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', ...rest }) => (
  <div {...rest} className={`rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-ink-900/70 ${className}`} />
);
