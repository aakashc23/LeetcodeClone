import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface RatingPoint {
  date: string;
  rating: number;
  change: number;
  contest: string;
  rank?: number;
}

/** Responsive SVG line chart of contest rating over time with hover / focus tooltips. */
const RatingChart: React.FC<{ points: RatingPoint[]; height?: number }> = ({ points, height = 200 }) => {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(Math.max(240, el.clientWidth)));
    ro.observe(el);
    setWidth(Math.max(240, el.clientWidth));
    return () => ro.disconnect();
  }, []);

  const geo = useMemo(() => {
    const padL = 40, padR = 14, padT = 14, padB = 26;
    const ratings = points.map((p) => p.rating);
    let min = Math.min(...ratings), max = Math.max(...ratings);
    if (min === max) { min -= 50; max += 50; }
    const span = max - min;
    min = Math.floor((min - span * 0.12) / 50) * 50;
    max = Math.ceil((max + span * 0.12) / 50) * 50;
    const w = width - padL - padR;
    const h = height - padT - padB;
    const times = points.map((p) => new Date(p.date).getTime());
    const t0 = Math.min(...times), t1 = Math.max(...times);
    const x = (i: number) => padL + (points.length === 1 || t1 === t0 ? (points.length === 1 ? w / 2 : (i / (points.length - 1)) * w) : ((times[i] - t0) / (t1 - t0)) * w);
    const y = (r: number) => padT + h - ((r - min) / (max - min)) * h;
    const coords = points.map((p, i) => [x(i), y(p.rating)] as const);
    const line = coords.map(([cx, cy], i) => `${i ? 'L' : 'M'}${cx.toFixed(1)},${cy.toFixed(1)}`).join(' ');
    const area = `${line} L${coords[coords.length - 1][0].toFixed(1)},${padT + h} L${coords[0][0].toFixed(1)},${padT + h} Z`;
    const ticks = Array.from({ length: 5 }, (_, i) => Math.round(min + ((max - min) * i) / 4));
    return { padL, padR, padT, padB, w, h, coords, line, area, ticks, y, min, max, t0, t1 };
  }, [points, width, height]);

  if (points.length === 0) return null;

  const fmt = (d: string) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' });
  const peak = points.reduce((a, b) => (b.rating > a.rating ? b : a), points[0]);
  const activePoint = active != null ? points[active] : null;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    let best = 0, dist = Infinity;
    geo.coords.forEach(([cx], i) => { const d = Math.abs(cx - px); if (d < dist) { dist = d; best = i; } });
    setActive(best);
  };

  return (
    <div ref={wrap} className="relative w-full">
      <svg
        width={width}
        height={height}
        className="block touch-pan-y"
        onPointerMove={onMove}
        onPointerLeave={() => setActive(null)}
        role="img"
        aria-label={`Contest rating over ${points.length} contest${points.length === 1 ? '' : 's'}. Peak ${peak.rating}.`}
      >
        <defs>
          <linearGradient id="rc-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F5C518" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#F5C518" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="rc-line" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#CA8A04" />
            <stop offset="100%" stopColor="#FDE047" />
          </linearGradient>
        </defs>
        {geo.ticks.map((t) => (
          <g key={t}>
            <line x1={geo.padL} x2={width - geo.padR} y1={geo.y(t)} y2={geo.y(t)} className="stroke-gray-200 dark:stroke-white/10" strokeDasharray="3 4" />
            <text x={geo.padL - 8} y={geo.y(t) + 3} textAnchor="end" fontSize={10} className="fill-gray-500 dark:fill-gray-400">{t}</text>
          </g>
        ))}
        <text x={geo.padL} y={height - 8} fontSize={10} className="fill-gray-500 dark:fill-gray-400">{fmt(points[0].date)}</text>
        {points.length > 1 && (
          <text x={width - geo.padR} y={height - 8} textAnchor="end" fontSize={10} className="fill-gray-500 dark:fill-gray-400">{fmt(points[points.length - 1].date)}</text>
        )}
        {points.length > 1 && <path d={geo.area} fill="url(#rc-area)" />}
        {points.length > 1 && <path d={geo.line} fill="none" stroke="url(#rc-line)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />}
        {active != null && (
          <line x1={geo.coords[active][0]} x2={geo.coords[active][0]} y1={geo.padT} y2={geo.padT + geo.h} className="stroke-gold-500/50" strokeDasharray="2 3" />
        )}
        {geo.coords.map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={active === i ? 6 : 3.5}
            tabIndex={0}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            aria-label={`${points[i].contest}: rating ${points[i].rating}, change ${points[i].change >= 0 ? '+' : ''}${points[i].change}`}
            className="cursor-pointer fill-gold-400 stroke-white outline-none dark:stroke-ink-800"
            strokeWidth={2}
            style={{ transition: 'r 0.12s' }}
          />
        ))}
      </svg>
      {activePoint && active != null && (
        <div
          className="pointer-events-none absolute z-10 w-48 -translate-x-1/2 rounded-xl bg-ink-950 p-3 text-xs text-white shadow-2xl ring-1 ring-gold-500/40"
          style={{
            left: Math.min(Math.max(geo.coords[active][0], 100), width - 100),
            top: Math.max(0, geo.coords[active][1] - 92),
          }}
          role="tooltip"
        >
          <div className="truncate font-bold text-gold-300">{activePoint.contest}</div>
          <div className="mt-0.5 text-[10px] text-gray-400">{fmt(activePoint.date)}</div>
          <div className="mt-2 flex items-end justify-between">
            <span className="text-xl font-extrabold tabular-nums">{activePoint.rating}</span>
            <span className={`font-bold tabular-nums ${activePoint.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {activePoint.change >= 0 ? '+' : ''}{activePoint.change}
            </span>
          </div>
          {activePoint.rank ? <div className="mt-1 text-gray-300">Rank #{activePoint.rank}</div> : null}
        </div>
      )}
    </div>
  );
};

export default RatingChart;
