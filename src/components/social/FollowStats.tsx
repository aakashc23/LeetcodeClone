import React, { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { X, Loader2, Users } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { API_URL } from '../../config/api';
import { Skeleton } from '../ux/Skeleton';
import UserRow, { type PersonRow } from './UserRow';
import { FOLLOW_CHANGED_EVENT } from './FollowButton';

type Kind = 'followers' | 'following';

const FollowStats: React.FC<{ username: string; className?: string }> = ({ username, className = '' }) => {
  const { token } = useAuth();
  const [counts, setCounts] = useState<{ followers: number; following: number } | null>(null);
  const [modal, setModal] = useState<Kind | null>(null);
  const [rows, setRows] = useState<PersonRow[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const headers = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;

  const loadCounts = useCallback(() => {
    if (!username) return;
    axios.get(`${API_URL}/social/${encodeURIComponent(username)}/summary`, headers)
      .then((r) => setCounts({ followers: r.data.followers, following: r.data.following }))
      .catch(() => setCounts({ followers: 0, following: 0 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, token]);

  useEffect(() => { setCounts(null); loadCounts(); }, [loadCounts]);

  // Keep the numbers in sync when someone clicks a FollowButton elsewhere on the page.
  useEffect(() => {
    const h = () => loadCounts();
    window.addEventListener(FOLLOW_CHANGED_EVENT, h);
    return () => window.removeEventListener(FOLLOW_CHANGED_EVENT, h);
  }, [loadCounts]);

  const fetchPage = useCallback(async (kind: Kind, p: number) => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${API_URL}/social/${encodeURIComponent(username)}/${kind}?page=${p}&limit=20`, headers);
      setRows((prev) => (p === 1 ? data.users : [...prev, ...data.users]));
      setHasMore(!!data.hasMore);
      setPage(p);
    } catch {
      setHasMore(false);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, token]);

  const openModal = (kind: Kind, el: HTMLButtonElement) => {
    triggerRef.current = el;
    setRows([]);
    setModal(kind);
    fetchPage(kind, 1);
  };
  const close = useCallback(() => {
    setModal(null);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab' && dialogRef.current) {
        const f = dialogRef.current.querySelectorAll<HTMLElement>('button, a[href]');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.querySelector<HTMLElement>('button')?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [modal, close]);

  if (!counts) {
    return <Skeleton className={`h-5 w-48 ${className}`} />;
  }

  const btn = 'rounded-md px-1 py-0.5 font-semibold text-gray-700 hover:text-gold-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:text-gray-200 dark:hover:text-gold-300';
  const nf = (n: number) => n.toLocaleString();

  return (
    <>
      <div className={`flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 ${className}`}>
        <button type="button" className={btn} onClick={(e) => openModal('followers', e.currentTarget)} aria-haspopup="dialog">
          <strong className="text-gray-900 dark:text-white">{nf(counts.followers)}</strong> {counts.followers === 1 ? 'follower' : 'followers'}
        </button>
        <span aria-hidden="true">·</span>
        <button type="button" className={btn} onClick={(e) => openModal('following', e.currentTarget)} aria-haspopup="dialog">
          <strong className="text-gray-900 dark:text-white">{nf(counts.following)}</strong> following
        </button>
      </div>

      {modal && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`${username}'s ${modal}`}
            className="flex max-h-[85vh] w-full flex-col overflow-hidden rounded-t-2xl border border-gray-200 bg-white shadow-2xl dark:border-gold-400/20 dark:bg-ink-900 sm:max-w-md sm:rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3.5 dark:border-white/10">
              <h2 className="text-base font-extrabold capitalize text-gray-900 dark:text-white">{modal}</h2>
              <button type="button" onClick={close} aria-label="Close" className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:hover:bg-white/10">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-2">
              {loading && rows.length === 0 ? (
                <div className="space-y-3 py-3" role="status" aria-label="Loading">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-3">
                      <Skeleton className="h-10 w-10" rounded="rounded-full" />
                      <div className="flex-1 space-y-2"><Skeleton className="h-3.5 w-1/2" /><Skeleton className="h-3 w-1/3" /></div>
                    </div>
                  ))}
                </div>
              ) : rows.length === 0 ? (
                <div className="py-12 text-center">
                  <Users className="mx-auto mb-2 h-9 w-9 text-gold-500/60" aria-hidden="true" />
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {modal === 'followers' ? 'No followers yet' : 'Not following anyone yet'}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-gray-100 dark:divide-white/5">
                  {rows.map((r) => (
                    <li key={r.username}><UserRow person={r} onNavigate={() => setModal(null)} /></li>
                  ))}
                </ul>
              )}
              {hasMore && (
                <div className="py-3 text-center">
                  <button type="button" disabled={loading} onClick={() => fetchPage(modal, page + 1)} className="inline-flex items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-bold text-gold-700 hover:bg-gold-400/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:text-gold-300">
                    {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Load more
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FollowStats;
