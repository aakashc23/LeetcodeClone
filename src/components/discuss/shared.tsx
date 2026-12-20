import React from 'react';
import { Link } from 'react-router-dom';

/** "3h ago" style relative time. */
export function timeAgo(input: string | number | Date | undefined | null): string {
  if (!input) return '';
  const t = new Date(input).getTime();
  if (Number.isNaN(t)) return '';
  const s = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (s < 45) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${Math.max(1, m)}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo}mo ago`;
  return `${Math.floor(d / 365)}y ago`;
}

export function fullDate(input: string | number | Date | undefined | null): string {
  if (!input) return '';
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export interface RatingTier {
  name: string;
  /** text colour class (works on light and dark) */
  text: string;
  /** solid dot / ring colour classes */
  dot: string;
  /** soft chip background + border */
  chip: string;
  /** raw colour for SVG */
  hex: string;
}

/** Contest rating tiers in the gold/ink palette family. */
export function ratingTier(rating?: number | null): RatingTier {
  const r = typeof rating === 'number' ? rating : 0;
  if (r >= 2400) return { name: 'Legend', text: 'text-red-600 dark:text-red-400', dot: 'bg-red-500', chip: 'bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300', hex: '#ef4444' };
  if (r >= 2100) return { name: 'Grandmaster', text: 'text-gold-700 dark:text-gold-300', dot: 'bg-gold-400', chip: 'bg-gold-400/15 border-gold-500/40 text-gold-800 dark:text-gold-300', hex: '#F5C518' };
  if (r >= 1900) return { name: 'Master', text: 'text-orange-600 dark:text-orange-300', dot: 'bg-orange-500', chip: 'bg-orange-500/10 border-orange-500/30 text-orange-700 dark:text-orange-300', hex: '#f97316' };
  if (r >= 1600) return { name: 'Expert', text: 'text-violet-600 dark:text-violet-300', dot: 'bg-violet-500', chip: 'bg-violet-500/10 border-violet-500/30 text-violet-700 dark:text-violet-300', hex: '#8b5cf6' };
  if (r >= 1400) return { name: 'Specialist', text: 'text-sky-600 dark:text-sky-300', dot: 'bg-sky-500', chip: 'bg-sky-500/10 border-sky-500/30 text-sky-700 dark:text-sky-300', hex: '#0ea5e9' };
  if (r >= 1200) return { name: 'Pupil', text: 'text-emerald-600 dark:text-emerald-300', dot: 'bg-emerald-500', chip: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300', hex: '#10b981' };
  return { name: 'Newbie', text: 'text-gray-500 dark:text-gray-400', dot: 'bg-gray-400', chip: 'bg-gray-500/10 border-gray-500/30 text-gray-600 dark:text-gray-300', hex: '#a3a3a3' };
}

const SIZE: Record<string, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-24 w-24 text-3xl',
};

/** Avatar with initials fallback and a rating-tier ring. */
export const Avatar: React.FC<{
  name: string;
  src?: string;
  rating?: number | null;
  size?: keyof typeof SIZE;
  ring?: boolean;
  className?: string;
}> = ({ name, src, rating, size = 'sm', ring = true, className = '' }) => {
  const tier = ratingTier(rating ?? undefined);
  const valid = src && !src.startsWith('default:');
  const initial = (src?.startsWith('default:') ? src.slice(8) : name || '?').charAt(0).toUpperCase();
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold select-none overflow-hidden
        bg-gradient-to-br from-gold-300 to-gold-600 text-ink-950 ${SIZE[size]} ${className}`}
      style={ring && rating != null ? { boxShadow: `0 0 0 2px var(--surface, #0A0A0A), 0 0 0 3.5px ${tier.hex}` } : undefined}
      aria-hidden="true"
    >
      {valid ? <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" /> : initial}
    </span>
  );
};

/** Author name with avatar and tier-coloured username. */
export const AuthorChip: React.FC<{
  username: string;
  rating?: number | null;
  size?: 'xs' | 'sm' | 'md';
}> = ({ username, rating, size = 'xs' }) => {
  const tier = ratingTier(rating ?? undefined);
  return (
    <Link
      to={`/profile/${encodeURIComponent(username)}`}
      onClick={(e) => e.stopPropagation()}
      className="group inline-flex min-w-0 items-center gap-2 rounded-full focus-visible:outline-none"
      title={rating != null ? `${username} · ${tier.name} (${rating})` : username}
    >
      <Avatar name={username} rating={rating} size={size} />
      <span className={`truncate text-sm font-semibold group-hover:underline ${rating != null ? tier.text : 'text-gray-700 dark:text-gray-200'}`}>
        {username}
      </span>
    </Link>
  );
};

export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`animate-pulse rounded-md bg-gray-200/80 dark:bg-white/[0.06] ${className}`} />
);

export const DIFFICULTY_STYLES: Record<string, string> = {
  Easy: 'text-emerald-700 bg-emerald-500/10 border-emerald-500/30 dark:text-emerald-300',
  Medium: 'text-gold-800 bg-gold-400/15 border-gold-500/40 dark:text-gold-300',
  Hard: 'text-red-700 bg-red-500/10 border-red-500/30 dark:text-red-300',
};

export const SURFACE =
  'rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-ink-800/80';
