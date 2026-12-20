import React from 'react';

export interface DiffCounts { easy: number; medium: number; hard: number }

const SEGMENTS = [
  { key: 'easy' as const, label: 'Easy', color: '#10b981' },
  { key: 'medium' as const, label: 'Medium', color: '#F5C518' },
  { key: 'hard' as const, label: 'Hard', color: '#ef4444' },
];

/**
 * Donut split into Easy / Medium / Hard arcs. Each arc's length is proportional to how many
 * problems exist at that difficulty, and the bright part shows how many the user solved.
 */
const DifficultyDonut: React.FC<{
  solved: DiffCounts;
  totals: DiffCounts;
  size?: number;
  stroke?: number;
}> = ({ solved, totals, size = 150, stroke = 11 }) => {
  const r = (size - stroke) / 2;
  const C = 2 * Math.PI * r;
  const safeTotals = {
    easy: Math.max(totals.easy, solved.easy),
    medium: Math.max(totals.medium, solved.medium),
    hard: Math.max(totals.hard, solved.hard),
  };
  const totalAll = safeTotals.easy + safeTotals.medium + safeTotals.hard;
  const solvedAll = solved.easy + solved.medium + solved.hard;
  const gap = totalAll > 0 ? 5 : 0; // px gap between arcs
  const usable = C - gap * SEGMENTS.length;
  let offset = 0;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img"
        aria-label={`Solved ${solvedAll} of ${totalAll} problems: ${solved.easy} easy, ${solved.medium} medium, ${solved.hard} hard`}>
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {totalAll === 0 && (
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-gray-200 dark:stroke-white/10" />
          )}
          {totalAll > 0 && SEGMENTS.map((seg) => {
            const total = safeTotals[seg.key];
            const len = (total / totalAll) * usable;
            const filled = total > 0 ? len * (solved[seg.key] / total) : 0;
            const start = offset;
            offset += len + gap;
            if (len <= 0) return null;
            return (
              <g key={seg.key}>
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={seg.color} strokeOpacity={0.18}
                  strokeWidth={stroke} strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-start}>
                  <title>{`${seg.label}: ${solved[seg.key]} / ${total}`}</title>
                </circle>
                {filled > 0 && (
                  <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={seg.color}
                    strokeWidth={stroke} strokeLinecap="butt" strokeDasharray={`${filled} ${C - filled}`}
                    strokeDashoffset={-start} style={{ transition: 'stroke-dasharray 0.8s ease' }}>
                    <title>{`${seg.label}: ${solved[seg.key]} / ${total}`}</title>
                  </circle>
                )}
              </g>
            );
          })}
        </g>
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-3xl font-extrabold leading-none tabular-nums text-gray-900 dark:text-white">{solvedAll}</span>
        <span className="mt-1 text-[11px] font-medium text-gray-500 dark:text-gray-400">
          {totalAll > 0 ? `of ${totalAll} solved` : 'solved'}
        </span>
      </div>
    </div>
  );
};

export default DifficultyDonut;
