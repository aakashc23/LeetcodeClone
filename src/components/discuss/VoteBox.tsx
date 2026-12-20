import React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

/** Compact vertical vote control (up / score / down). */
const VoteBox: React.FC<{
  score: number;
  upvoted: boolean;
  downvoted: boolean;
  disabled?: boolean;
  loading?: boolean;
  onVote: (type: 'up' | 'down') => void;
  size?: 'sm' | 'md';
  horizontal?: boolean;
}> = ({ score, upvoted, downvoted, disabled, loading, onVote, size = 'md', horizontal }) => {
  const icon = size === 'md' ? 'h-5 w-5' : 'h-4 w-4';
  const btn = `inline-flex items-center justify-center rounded-lg transition-colors focus-visible:outline-none
    ${size === 'md' ? 'h-8 w-8' : 'h-7 w-7'} disabled:cursor-not-allowed disabled:opacity-50`;
  return (
    <div className={`flex items-center ${horizontal ? 'flex-row gap-1' : 'flex-col gap-0.5'}`} aria-busy={loading}>
      <button
        type="button"
        aria-label="Upvote"
        aria-pressed={upvoted}
        title={disabled ? 'Log in to vote' : 'Upvote'}
        disabled={disabled || loading}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); onVote('up'); }}
        className={`${btn} ${upvoted ? 'bg-gold-400 text-ink-950' : 'text-gray-400 hover:bg-gold-400/15 hover:text-gold-600 dark:hover:text-gold-300'}`}
      >
        <ChevronUp className={icon} strokeWidth={2.5} />
      </button>
      <span
        className={`min-w-[1.5rem] text-center text-sm font-bold tabular-nums ${
          upvoted ? 'text-gold-600 dark:text-gold-300' : downvoted ? 'text-red-500' : 'text-gray-700 dark:text-gray-200'
        }`}
        aria-label={`Score ${score}`}
      >
        {score}
      </span>
      <button
        type="button"
        aria-label="Downvote"
        aria-pressed={downvoted}
        title={disabled ? 'Log in to vote' : 'Downvote'}
        disabled={disabled || loading}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); onVote('down'); }}
        className={`${btn} ${downvoted ? 'bg-red-500 text-white' : 'text-gray-400 hover:bg-red-500/10 hover:text-red-500'}`}
      >
        <ChevronDown className={icon} strokeWidth={2.5} />
      </button>
    </div>
  );
};

export default VoteBox;
