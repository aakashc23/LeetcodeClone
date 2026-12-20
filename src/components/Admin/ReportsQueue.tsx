import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Flag, ShieldCheck, Trash2, Lock, X, Loader2, ExternalLink, Inbox } from 'lucide-react';
import { API_URL } from '../../config/api';
import { showError, showSuccess } from '../../utils/toast';
import { timeAgo, fullDate } from '../discuss/shared';
import { Skeleton } from '../ux/Skeleton';

type Status = 'open' | 'resolved' | 'dismissed';
type Action = 'none' | 'delete_content' | 'lock_discussion';

interface ReportItem {
  _id: string;
  targetType: 'discussion' | 'comment' | 'user';
  reason: string;
  details: string;
  status: Status;
  createdAt: string;
  resolvedAt?: string;
  resolution?: string;
  resolvedBy: string | null;
  reporter: { username: string } | null;
  targetUser: { username: string } | null;
  content: { exists: boolean; title?: string; preview?: string; isLocked?: boolean } | null;
  link: string;
}

const REASON_LABEL: Record<string, string> = {
  spam: 'Spam', abuse: 'Abuse', 'off-topic': 'Off-topic', plagiarism: 'Plagiarism', other: 'Other',
};

interface Pending {
  report: ReportItem;
  status: 'resolved' | 'dismissed';
  action: Action;
}

const CONFIRM_TEXT: Record<string, string> = {
  dismiss: 'Dismiss this report? The reporter is told no violation was found.',
  none: 'Mark this report as resolved without touching the content?',
  delete_content: 'Permanently delete the reported content? This cannot be undone.',
  lock_discussion: 'Lock the discussion so nobody can add comments?',
};

const ReportsQueue: React.FC<{ onOpenCountChange?: (n: number) => void }> = ({ onOpenCountChange }) => {
  const [status, setStatus] = useState<Status>('open');
  const [items, setItems] = useState<ReportItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<Pending | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const headers = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

  const syncCount = useCallback(() => {
    axios.get(`${API_URL}/reports/stats`, headers()).then((r) => onOpenCountChange?.(r.data.open || 0)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onOpenCountChange]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${API_URL}/reports?status=${status}&page=${page}&limit=10`, headers());
      setItems(data.items);
      setTotalPages(data.totalPages || 1);
    } catch {
      showError('Could not load reports');
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { syncCount(); }, [syncCount]);

  const confirm = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      const { data } = await axios.patch(
        `${API_URL}/reports/${pending.report._id}`,
        { status: pending.status, action: pending.action, resolution: note.trim() },
        headers(),
      );
      showSuccess(data.closed > 1 ? `Done. ${data.closed} reports closed.` : 'Report updated');
      setPending(null);
      setNote('');
      await load();
      syncCount();
    } catch (e: any) {
      showError(e?.response?.data?.message || 'Could not update report');
    } finally {
      setBusy(false);
    }
  };

  const ask = (report: ReportItem, st: 'resolved' | 'dismissed', action: Action) => {
    setNote('');
    setPending({ report, status: st, action });
  };

  const tabBtn = (s: Status) => (
    <button
      key={s}
      type="button"
      role="tab"
      aria-selected={status === s}
      onClick={() => { setStatus(s); setPage(1); }}
      className={`rounded-lg px-4 py-1.5 text-sm font-semibold capitalize transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${
        status === s ? 'bg-gold-400 text-ink-950' : 'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'
      }`}
    >
      {s}
    </button>
  );

  const confirmKey = pending ? (pending.status === 'dismissed' ? 'dismiss' : pending.action) : 'none';

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white">
          <Flag className="h-5 w-5 text-gold-500" aria-hidden="true" /> Content reports
        </h3>
        <div role="tablist" aria-label="Report status" className="inline-flex rounded-xl border border-gray-200 bg-white p-1 dark:border-white/10 dark:bg-ink-800/80">
          {(['open', 'resolved', 'dismissed'] as Status[]).map(tabBtn)}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3" role="status" aria-label="Loading reports">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-32 w-full" rounded="rounded-xl" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 px-6 py-14 text-center dark:border-white/15">
          <Inbox className="mx-auto mb-3 h-10 w-10 text-gold-500/60" aria-hidden="true" />
          <p className="font-bold text-gray-900 dark:text-white">{status === 'open' ? 'Queue is clear' : `No ${status} reports`}</p>
          <p className="text-sm text-gray-600 dark:text-gray-400">{status === 'open' ? 'Nothing needs moderation right now.' : 'Nothing here yet.'}</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((r) => (
            <li key={r._id} className="rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-ink-800/80">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 font-bold uppercase text-red-600 dark:text-red-400">{REASON_LABEL[r.reason] || r.reason}</span>
                <span className="rounded-full border border-gray-200 px-2 py-0.5 font-semibold capitalize text-gray-600 dark:border-white/10 dark:text-gray-300">{r.targetType}</span>
                <span className="text-gray-500 dark:text-gray-400">
                  by <strong className="text-gray-800 dark:text-gray-200">{r.reporter?.username || 'deleted user'}</strong>
                  {' · '}<time dateTime={r.createdAt} title={fullDate(r.createdAt)}>{timeAgo(r.createdAt)}</time>
                </span>
                {r.targetUser && <span className="text-gray-500 dark:text-gray-400">· about <strong className="text-gray-800 dark:text-gray-200">{r.targetUser.username}</strong></span>}
              </div>

              {r.content && (
                <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                  {r.content.exists ? (
                    <>
                      <p className="truncate text-sm font-bold text-gray-900 dark:text-white">{r.content.title}</p>
                      <p className="mt-1 line-clamp-3 break-words text-sm text-gray-600 dark:text-gray-400">{r.content.preview}</p>
                      {r.content.isLocked && <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-red-500"><Lock className="h-3 w-3" aria-hidden="true" /> Locked</span>}
                    </>
                  ) : (
                    <p className="text-sm italic text-gray-500">This content no longer exists.</p>
                  )}
                </div>
              )}
              {r.details && <p className="mt-2 text-sm text-gray-700 dark:text-gray-300"><span className="font-semibold">Reporter note:</span> {r.details}</p>}

              {r.status === 'open' ? (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => ask(r, 'dismissed', 'none')} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:border-white/15 dark:text-gray-200 dark:hover:bg-white/5">
                    <X className="h-4 w-4" aria-hidden="true" /> Dismiss
                  </button>
                  <button type="button" onClick={() => ask(r, 'resolved', 'none')} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 px-3 py-1.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 dark:text-emerald-300">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Resolve
                  </button>
                  {r.targetType !== 'user' && r.content?.exists && (
                    <>
                      <button type="button" onClick={() => ask(r, 'resolved', 'lock_discussion')} disabled={r.content.isLocked} className="inline-flex items-center gap-1.5 rounded-lg border border-orange-500/40 px-3 py-1.5 text-sm font-semibold text-orange-700 hover:bg-orange-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 disabled:opacity-40 dark:text-orange-300">
                        <Lock className="h-4 w-4" aria-hidden="true" /> Lock discussion
                      </button>
                      <button type="button" onClick={() => ask(r, 'resolved', 'delete_content')} className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 dark:text-red-400">
                        <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete {r.targetType === 'comment' ? 'comment' : 'post'}
                      </button>
                    </>
                  )}
                  <Link to={r.link} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-gold-700 hover:underline dark:text-gold-300">
                    View <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                  {r.status === 'resolved' ? 'Resolved' : 'Dismissed'} by <strong>{r.resolvedBy || 'admin'}</strong>
                  {r.resolvedAt && <> · {timeAgo(r.resolvedAt)}</>}
                  {r.resolution && <> · {r.resolution}</>}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-3 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-gray-300 px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-white/15 dark:text-gray-200">Previous</button>
          <span className="text-gray-600 dark:text-gray-400">Page {page} of {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-gray-300 px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-white/15 dark:text-gray-200">Next</button>
        </div>
      )}

      {pending && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) setPending(null); }}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="rq-confirm-title" aria-describedby="rq-confirm-desc" className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl dark:border-gold-400/20 dark:bg-ink-900">
            <h4 id="rq-confirm-title" className="text-lg font-extrabold text-gray-900 dark:text-white">Are you sure?</h4>
            <p id="rq-confirm-desc" className="mt-1 text-sm text-gray-600 dark:text-gray-400">{CONFIRM_TEXT[confirmKey]}</p>
            <label htmlFor="rq-note" className="mb-1 mt-4 block text-sm font-semibold text-gray-800 dark:text-gray-200">Moderator note <span className="font-normal text-gray-500">(optional)</span></label>
            <textarea id="rq-note" value={note} onChange={(e) => setNote(e.target.value.slice(0, 500))} rows={2} className="w-full resize-none rounded-xl border border-gray-300 bg-white p-2.5 text-sm text-gray-900 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/40 dark:border-white/15 dark:bg-ink-800 dark:text-white" />
            <div className="mt-4 flex justify-end gap-3">
              <button type="button" disabled={busy} onClick={() => setPending(null)} className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-white/15 dark:text-gray-200 dark:hover:bg-white/5">Cancel</button>
              <button type="button" disabled={busy} onClick={confirm} autoFocus className={`inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${pending.action === 'delete_content' ? 'bg-red-600 text-white hover:bg-red-700' : 'btn-gold'}`}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsQueue;
