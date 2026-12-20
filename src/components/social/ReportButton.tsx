import React, { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Flag, X, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { API_URL } from '../../config/api';
import { showError, showSuccess, showInfo } from '../../utils/toast';

interface Props {
  targetType: 'discussion' | 'comment' | 'user';
  discussionId?: string;
  commentId?: string;
  username?: string;
  /** author username of the content; the button hides for your own content */
  authorUsername?: string;
  compact?: boolean;
}

const REASONS: { key: string; label: string; hint: string }[] = [
  { key: 'spam', label: 'Spam or advertising', hint: 'Promotions, repeated or irrelevant links' },
  { key: 'abuse', label: 'Harassment or abuse', hint: 'Insults, hate or threats' },
  { key: 'off-topic', label: 'Off-topic', hint: 'Does not belong in this discussion' },
  { key: 'plagiarism', label: 'Plagiarism / leaked solution', hint: 'Copied content or contest answers' },
  { key: 'other', label: 'Something else', hint: 'Tell us more below' },
];

const ReportButton: React.FC<Props> = ({ targetType, discussionId, commentId, username, authorUsername, compact }) => {
  const { user, token } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('spam');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    btnRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab' && dialogRef.current) {
        const f = dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), textarea, input');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    dialogRef.current?.querySelector<HTMLElement>('input')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close]);

  if (!user || !token) return null;
  if (authorUsername && authorUsername === user.username) return null;
  if (targetType === 'user' && username === user.username) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await axios.post(
        `${API_URL}/reports`,
        { targetType, discussionId, commentId, username, reason, details: details.trim() },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      showSuccess('Report sent. Thanks for keeping CodeThrone safe.');
      setOpen(false);
      setDetails('');
      setReason('spam');
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 409) { showInfo('You have already reported this.'); setOpen(false); }
      else showError(err?.response?.data?.message || 'Could not send report');
    } finally {
      setBusy(false);
    }
  };

  const noun = targetType === 'comment' ? 'comment' : targetType === 'user' ? 'user' : 'post';

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Report this ${noun}`}
        title={`Report this ${noun}`}
        aria-haspopup="dialog"
        className={`inline-flex items-center gap-1.5 rounded-md text-gray-500 transition-colors hover:bg-red-500/10 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 dark:text-gray-400 dark:hover:text-red-400 ${compact ? 'px-1.5 py-0.5 text-xs' : 'px-3 py-1.5 text-sm font-semibold'}`}
      >
        <Flag className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
        {!compact && 'Report'}
      </button>

      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          <form
            ref={dialogRef as any}
            onSubmit={submit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-title"
            className="flex max-h-[92vh] w-full flex-col overflow-y-auto rounded-t-2xl border border-gray-200 bg-white p-5 shadow-2xl dark:border-gold-400/20 dark:bg-ink-900 sm:max-w-md sm:rounded-2xl"
          >
            <div className="mb-1 flex items-start justify-between gap-3">
              <h2 id="report-title" className="text-lg font-extrabold text-gray-900 dark:text-white">Report this {noun}</h2>
              <button type="button" onClick={close} aria-label="Close" className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:hover:bg-white/10">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">Reports are private. Moderators review every one.</p>

            <fieldset className="space-y-2">
              <legend className="sr-only">Reason</legend>
              {REASONS.map((r) => (
                <label
                  key={r.key}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors focus-within:ring-2 focus-within:ring-gold-400 ${
                    reason === r.key ? 'border-gold-500/60 bg-gold-400/10' : 'border-gray-200 hover:border-gold-500/30 dark:border-white/10'
                  }`}
                >
                  <input type="radio" name="reason" value={r.key} checked={reason === r.key} onChange={() => setReason(r.key)} className="mt-1 accent-yellow-500" />
                  <span>
                    <span className="block text-sm font-semibold text-gray-900 dark:text-white">{r.label}</span>
                    <span className="block text-xs text-gray-500 dark:text-gray-400">{r.hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>

            <label htmlFor="report-details" className="mb-1 mt-4 block text-sm font-semibold text-gray-800 dark:text-gray-200">
              Details <span className="font-normal text-gray-500">(optional)</span>
            </label>
            <textarea
              id="report-details"
              value={details}
              onChange={(e) => setDetails(e.target.value.slice(0, 500))}
              rows={3}
              placeholder="Anything that helps us understand the problem"
              className="w-full resize-none rounded-xl border border-gray-300 bg-white p-3 text-sm text-gray-900 placeholder-gray-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/40 dark:border-white/15 dark:bg-ink-800 dark:text-white"
            />
            <p className="mt-1 text-right text-xs text-gray-500">{details.length}/500</p>

            <div className="mt-4 flex justify-end gap-3">
              <button type="button" onClick={close} className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:border-white/15 dark:text-gray-200 dark:hover:bg-white/5">
                Cancel
              </button>
              <button type="submit" disabled={busy} className="btn-gold inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 disabled:opacity-60">
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Submit report
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};

export default ReportButton;
