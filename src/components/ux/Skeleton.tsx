import React from 'react';

/** Base shimmering block. Size it with Tailwind classes via `className`. */
export const Skeleton: React.FC<{ className?: string; rounded?: string; style?: React.CSSProperties }> = ({
  className = '',
  rounded = 'rounded-lg',
  style,
}) => (
  <div aria-hidden="true" className={`ct-skeleton ${rounded} ${className}`} style={style} />
);

/** n lines of text; the last line is shorter. */
export const SkeletonText: React.FC<{ lines?: number; className?: string }> = ({ lines = 3, className = '' }) => (
  <div className={`space-y-2.5 ${className}`} role="status" aria-label="Loading">
    {Array.from({ length: lines }).map((_, i) => (
      <Skeleton key={i} className={`h-3.5 ${i === lines - 1 && lines > 1 ? 'w-2/3' : 'w-full'}`} />
    ))}
  </div>
);

export const SkeletonAvatar: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <Skeleton rounded="rounded-full" className="shrink-0" style={{ width: size, height: size }} />
);

/** Generic card placeholder (title, text, footer chip). */
export const SkeletonCard: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    role="status"
    aria-label="Loading"
    className={`rounded-2xl border border-gray-200 dark:border-yellow-400/15 bg-white/60 dark:bg-ink-900/60 p-5 ${className}`}
  >
    <div className="flex items-center gap-3 mb-4">
      <SkeletonAvatar size={36} />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-1/2" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    </div>
    <SkeletonText lines={3} />
    <Skeleton className="h-7 w-24 mt-5" rounded="rounded-full" />
  </div>
);

/** Table/list rows (problem lists, leaderboards...). */
export const SkeletonRows: React.FC<{ rows?: number; className?: string }> = ({ rows = 6, className = '' }) => (
  <div role="status" aria-label="Loading" className={`divide-y divide-gray-200/70 dark:divide-white/5 ${className}`}>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex items-center gap-4 py-3.5">
        <Skeleton className="h-4 w-8" />
        <Skeleton className="h-4 flex-1 max-w-md" />
        <Skeleton className="h-5 w-16 ml-auto" rounded="rounded-full" />
      </div>
    ))}
  </div>
);

/** A single stat tile placeholder. */
export const SkeletonStat: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`space-y-2 ${className}`} role="status" aria-label="Loading">
    <Skeleton className="h-8 w-20 mx-auto" />
    <Skeleton className="h-3 w-24 mx-auto" />
  </div>
);

export default Skeleton;
