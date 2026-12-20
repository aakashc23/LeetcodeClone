import React from 'react';
import { Link } from 'react-router-dom';
import DifficultyDonut, { DiffCounts } from '../profile/DifficultyDonut';
import { Skeleton } from '../discuss/shared';

const ROWS = [
  { key: 'easy' as const, label: 'Easy', bar: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' },
  { key: 'medium' as const, label: 'Medium', bar: 'bg-gold-400', text: 'text-gold-700 dark:text-gold-300' },
  { key: 'hard' as const, label: 'Hard', bar: 'bg-red-500', text: 'text-red-600 dark:text-red-400' },
];

/** Solved / total summary with per-difficulty bars. Works logged out (shows catalogue totals + CTA). */
const ProgressSummary: React.FC<{
  loggedIn: boolean;
  loading: boolean;
  totals: (DiffCounts & { total: number }) | null;
  solved: DiffCounts;
  attempted: number;
}> = ({ loggedIn, loading, totals, solved, attempted }) => {
  const t: DiffCounts = totals || { easy: 0, medium: 0, hard: 0 };
  const solvedTotal = solved.easy + solved.medium + solved.hard;
  const total = totals?.total ?? t.easy + t.medium + t.hard;
  const pct = total > 0 ? Math.round((solvedTotal / total) * 100) : 0;

  return (
    <section
      aria-label="Your progress"
      className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-ink-800/80 sm:p-6"
    >
      {loading ? (
        <div className="flex items-center gap-6">
          <Skeleton className="h-[130px] w-[130px] rounded-full" />
          <div className="flex-1 space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:gap-8">
          <DifficultyDonut solved={loggedIn ? solved : { easy: 0, medium: 0, hard: 0 }} totals={t} size={130} stroke={10} />
          <div className="w-full min-w-0 flex-1">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                {loggedIn ? 'Your progress' : 'Problem set'}
              </h2>
              {loggedIn ? (
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  {pct}% complete{attempted > 0 ? ` · ${attempted} attempted` : ''}
                </span>
              ) : (
                <Link to="/login" className="text-xs font-bold text-gold-700 hover:underline dark:text-gold-300">
                  Log in to track progress
                </Link>
              )}
            </div>
            <div className="space-y-3">
              {ROWS.map((r) => {
                const done = loggedIn ? solved[r.key] : 0;
                const all = t[r.key];
                return (
                  <div key={r.key}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className={`font-bold ${r.text}`}>{r.label}</span>
                      <span className="tabular-nums text-gray-600 dark:text-gray-300">
                        {loggedIn && <span className="font-bold text-gray-900 dark:text-white">{done}</span>}
                        {loggedIn && ' / '}{all}
                      </span>
                    </div>
                    <div
                      className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-white/[0.07]"
                      role="progressbar"
                      aria-label={`${r.label} solved`}
                      aria-valuemin={0}
                      aria-valuemax={all}
                      aria-valuenow={done}
                    >
                      <div className={`h-full rounded-full ${r.bar} transition-all duration-700`} style={{ width: `${all ? Math.min(100, (done / all) * 100) : 0}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default ProgressSummary;
