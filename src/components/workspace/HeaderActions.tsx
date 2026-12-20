import React from 'react'
import { ChevronLeft, ChevronRight, Star } from 'lucide-react'

export interface Neighbor {
  _id: string
  title: string
}

export const BookmarkStar: React.FC<{ bookmarked: boolean; busy?: boolean; onToggle: () => void }> = ({ bookmarked, busy, onToggle }) => (
  <button
    type="button"
    onClick={onToggle}
    disabled={busy}
    aria-pressed={bookmarked}
    aria-label={bookmarked ? 'Remove from favorites' : 'Add to favorites'}
    title={bookmarked ? 'Remove from favorites' : 'Add to favorites'}
    className={`inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 ${
      bookmarked
        ? 'border-gold-400 bg-gold-100 text-gold-600 dark:border-gold-500/50 dark:bg-gold-500/15 dark:text-gold-400'
        : 'border-gray-200 bg-white text-gray-400 hover:text-gold-600 dark:border-white/10 dark:bg-ink-800 dark:hover:text-gold-400'
    }`}
  >
    <Star className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} />
  </button>
)

export const PrevNext: React.FC<{ prev: Neighbor | null; next: Neighbor | null; onGo: (id: string) => void }> = ({ prev, next, onGo }) => {
  const base =
    'inline-flex h-8 items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 text-xs font-medium text-gray-700 transition-colors hover:border-gold-400 hover:text-gold-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-700 dark:border-white/10 dark:bg-ink-800 dark:text-gray-300 dark:hover:text-gold-400 dark:disabled:hover:border-white/10 dark:disabled:hover:text-gray-300'
  return (
    <div className="flex items-center gap-1.5">
      <button type="button" disabled={!prev} onClick={() => prev && onGo(prev._id)} aria-label={prev ? `Previous problem: ${prev.title}` : 'No previous problem'} title={prev ? `Previous: ${prev.title}` : 'No previous problem'} className={base}>
        <ChevronLeft className="h-4 w-4" />
        <span className="hidden sm:inline">Prev</span>
      </button>
      <button type="button" disabled={!next} onClick={() => next && onGo(next._id)} aria-label={next ? `Next problem: ${next.title}` : 'No next problem'} title={next ? `Next: ${next.title}` : 'No next problem'} className={base}>
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  )
}

export const DraftNotice: React.FC<{ onUndo: () => void; onDismiss: () => void }> = ({ onUndo, onDismiss }) => (
  <div role="status" className="inline-flex items-center gap-2 rounded-full border border-gold-300 bg-gold-50 px-3 py-1 text-xs text-gold-800 dark:border-gold-500/30 dark:bg-gold-500/10 dark:text-gold-300">
    <span>Draft restored</span>
    <button type="button" onClick={onUndo} className="font-semibold underline underline-offset-2 hover:no-underline focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 rounded">
      Start from template
    </button>
    <button type="button" onClick={onDismiss} aria-label="Dismiss" className="leading-none opacity-70 hover:opacity-100">
      ×
    </button>
  </div>
)
