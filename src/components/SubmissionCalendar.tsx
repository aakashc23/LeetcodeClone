import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, CalendarDays, Activity } from 'lucide-react';

interface SubmissionCalendarProps {
  submissions: Array<{
    date: string;
    status: string;
  }>;
}

const DAY = 86400000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const CELL = 12;
const GAP = 3;
const LEFT = 30; // weekday label gutter
const TOP = 18; // month label row

const key = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const utcDay = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

// 0 = none, 1..4 gold intensity
const LEVELS = [
  'bg-gray-100 dark:bg-white/[0.06]',
  'bg-gold-200 dark:bg-gold-400/25',
  'bg-gold-300 dark:bg-gold-400/50',
  'bg-gold-400 dark:bg-gold-400/80',
  'bg-gold-600 dark:bg-gold-300',
];
const level = (n: number) => (n <= 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 6 ? 3 : 4);

interface Cell {
  ms: number;
  key: string;
  count: number;
  accepted: number;
  inYear: boolean;
}

const SubmissionCalendar: React.FC<SubmissionCalendarProps> = ({ submissions }) => {
  const now = new Date();
  const thisYear = now.getUTCFullYear();
  const todayKey = key(utcDay(now));
  const scroller = useRef<HTMLDivElement>(null);
  const [year, setYear] = useState(thisYear);
  const [hover, setHover] = useState<{ cell: Cell; x: number; y: number; w: number } | null>(null);

  // day -> counts
  const byDay = useMemo(() => {
    const m = new Map<string, { count: number; accepted: number }>();
    for (const s of submissions || []) {
      const t = new Date(s.date);
      if (Number.isNaN(t.getTime())) continue;
      const k = key(utcDay(t));
      const e = m.get(k) || { count: 0, accepted: 0 };
      e.count++;
      if (s.status === 'accepted') e.accepted++;
      m.set(k, e);
    }
    return m;
  }, [submissions]);

  const firstYear = useMemo(() => {
    let min = thisYear;
    byDay.forEach((_, k) => { min = Math.min(min, Number(k.slice(0, 4))); });
    return min;
  }, [byDay, thisYear]);

  const { weeks, monthLabels, yearTotal, yearActive } = useMemo(() => {
    const start = Date.UTC(year, 0, 1);
    const end = Date.UTC(year, 11, 31);
    const first = start - new Date(start).getUTCDay() * DAY; // Sunday on/before Jan 1
    const wks: Cell[][] = [];
    const labels: { col: number; label: string }[] = [];
    let total = 0;
    let active = 0;
    let lastMonth = -1;
    for (let ws = first; ws <= end; ws += 7 * DAY) {
      const col: Cell[] = [];
      for (let i = 0; i < 7; i++) {
        const ms = ws + i * DAY;
        const inYear = ms >= start && ms <= end;
        const d = inYear ? byDay.get(key(ms)) : undefined;
        if (d) { total += d.count; active++; }
        col.push({ ms, key: key(ms), count: d?.count || 0, accepted: d?.accepted || 0, inYear });
      }
      const anchor = col.find((c) => c.inYear);
      if (anchor) {
        const mo = new Date(anchor.ms).getUTCMonth();
        if (mo !== lastMonth) { labels.push({ col: wks.length, label: MONTHS[mo] }); lastMonth = mo; }
      }
      wks.push(col);
    }
    return { weeks: wks, monthLabels: labels, yearTotal: total, yearActive: active };
  }, [year, byDay]);

  // Streaks across all data (UTC days)
  const { current, longest } = useMemo(() => {
    const days = [...byDay.keys()].map((k) => Date.parse(k)).sort((a, b) => a - b);
    let best = 0;
    let run = 0;
    let prev = -Infinity;
    for (const d of days) {
      run = d - prev === DAY ? run + 1 : 1;
      best = Math.max(best, run);
      prev = d;
    }
    const today = Date.parse(todayKey);
    let cur = 0;
    let cursor = byDay.has(todayKey) ? today : today - DAY;
    while (byDay.has(key(cursor))) { cur++; cursor -= DAY; }
    return { current: cur, longest: best };
  }, [byDay, todayKey]);

  // Show the most recent weeks first on narrow screens
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = year === thisYear ? el.scrollWidth : 0;
  }, [year, thisYear, weeks.length]);

  const fmt = (ms: number) =>
    new Date(ms).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

  const stat = (icon: React.ReactNode, label: string, value: string | number, hint?: string) => (
    <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 dark:border-white/10 dark:bg-white/[0.03]" title={hint}>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold-400/15 text-gold-700 dark:text-gold-300">{icon}</span>
      <div className="min-w-0 leading-tight">
        <div className="text-lg font-extrabold tabular-nums text-gray-900 dark:text-white">{value}</div>
        <div className="truncate text-[11px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</div>
      </div>
    </div>
  );

  const gridWidth = weeks.length * (CELL + GAP) - GAP;

  return (
    <section
      aria-label="Submission activity"
      className="relative rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-ink-800/80 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            <span className="tabular-nums">{yearTotal.toLocaleString()}</span> submission{yearTotal === 1 ? '' : 's'} in {year}
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">Every square is a day you showed up.</p>
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-gray-200 p-0.5 dark:border-white/10" role="group" aria-label="Select year">
          <button
            type="button"
            aria-label="Previous year"
            disabled={year <= firstYear}
            onClick={() => setYear((y) => y - 1)}
            className="rounded-lg p-1.5 text-gray-600 hover:bg-gold-400/15 disabled:opacity-30 dark:text-gray-300"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[3.5rem] text-center text-sm font-bold tabular-nums text-gray-900 dark:text-white">{year}</span>
          <button
            type="button"
            aria-label="Next year"
            disabled={year >= thisYear}
            onClick={() => setYear((y) => y + 1)}
            className="rounded-lg p-1.5 text-gray-600 hover:bg-gold-400/15 disabled:opacity-30 dark:text-gray-300"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {stat(<CalendarDays className="h-4 w-4" />, `Active days in ${year}`, yearActive)}
        {stat(<Flame className="h-4 w-4" />, 'Current streak', `${current} day${current === 1 ? '' : 's'}`, 'Consecutive days with a submission, ending today or yesterday')}
        {stat(<Activity className="h-4 w-4" />, 'Max streak', `${longest} day${longest === 1 ? '' : 's'}`)}
      </div>

      <div className="relative">
        <div ref={scroller} className="overflow-x-auto pb-2" onMouseLeave={() => setHover(null)}>
          <div
            className="relative"
            style={{ width: LEFT + gridWidth, height: TOP + 7 * (CELL + GAP) - GAP }}
            role="img"
            aria-label={`Submission heatmap for ${year}: ${yearTotal} submissions across ${yearActive} active days`}
          >
            {monthLabels.map((m) => (
              <span
                key={`${m.label}-${m.col}`}
                className="absolute text-[10px] font-semibold leading-none text-gray-500 dark:text-gray-400"
                style={{ left: LEFT + m.col * (CELL + GAP), top: 0 }}
              >
                {m.label}
              </span>
            ))}
            {['Mon', 'Wed', 'Fri'].map((d, i) => (
              <span
                key={d}
                className="absolute text-[10px] leading-none text-gray-500 dark:text-gray-400"
                style={{ left: 0, top: TOP + (i * 2 + 1) * (CELL + GAP) + 1 }}
              >
                {d}
              </span>
            ))}
            <div
              className="absolute grid"
              style={{
                left: LEFT,
                top: TOP,
                gridAutoFlow: 'column',
                gridTemplateRows: `repeat(7, ${CELL}px)`,
                gridAutoColumns: `${CELL}px`,
                gap: GAP,
              }}
            >
              {weeks.flatMap((col) =>
                col.map((c) =>
                  c.inYear ? (
                    <div
                      key={c.key}
                      className={`rounded-[3px] transition-transform hover:scale-125 ${LEVELS[level(c.count)]} ${
                        c.key === todayKey ? 'ring-1 ring-gold-500' : ''
                      }`}
                      aria-label={`${c.count} submissions on ${fmt(c.ms)}`}
                      onMouseEnter={(e) => {
                        const host = e.currentTarget.closest('section')!.getBoundingClientRect();
                        const rb = e.currentTarget.getBoundingClientRect();
                        setHover({ cell: c, x: rb.left - host.left + rb.width / 2, y: rb.top - host.top, w: host.width });
                      }}
                    />
                  ) : (
                    <div key={c.key} aria-hidden="true" />
                  )
                )
              )}
            </div>
          </div>
        </div>
      </div>
      {hover && (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-ink-950 px-2.5 py-1.5 text-xs font-medium text-white shadow-xl ring-1 ring-gold-500/40"
          style={{ left: Math.min(Math.max(100, hover.x), Math.max(100, hover.w - 100)), top: hover.y - 6 }}
        >
          <span className="font-bold text-gold-300">{hover.cell.count} submission{hover.cell.count === 1 ? '' : 's'}</span>
          {' '}on {fmt(hover.cell.ms)}
          {hover.cell.accepted > 0 && <span className="text-emerald-300"> · {hover.cell.accepted} accepted</span>}
        </div>
      )}

      <div className="mt-2 flex items-center justify-end gap-1.5 text-[11px] text-gray-500 dark:text-gray-400">
        <span>Less</span>
        {LEVELS.map((c, i) => (
          <span key={i} className={`h-3 w-3 rounded-[3px] ${c}`} />
        ))}
        <span>More</span>
      </div>
    </section>
  );
};

export default SubmissionCalendar;
