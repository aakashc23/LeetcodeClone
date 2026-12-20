import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Bell, CheckCheck, BellOff } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { timeAgo } from '../discuss/shared';
import { Skeleton } from '../ux/Skeleton';
import { TypeIcon } from './notificationMeta';
import { loadLatest, markAllRead, markRead, useNotificationStore, type NotificationItem } from './notificationStore';

export default function NotificationBell() {
  const { token } = useAuth();
  const store = useNotificationStore(token);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const close = useCallback((refocus = false) => {
    setOpen(false);
    if (refocus) btnRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(true);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, close]);

  // Re-fetch the preview if the unread count changed while the popover is open.
  useEffect(() => {
    if (open && !store.loaded && !store.loading) loadLatest();
  }, [open, store.loaded, store.loading]);

  const onItem = (n: NotificationItem) => {
    if (!n.read) markRead([n._id]);
    close();
    if (n.link) navigate(n.link);
  };

  const count = store.unreadCount;
  const badge = count > 99 ? '99+' : String(count);

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
        className="relative rounded-lg p-2 text-gray-600 transition-colors hover:bg-gold-400/15 hover:text-gold-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:text-gray-300 dark:hover:text-gold-300"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {count > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold-400 px-1 text-[10px] font-extrabold leading-none text-ink-950 ring-2 ring-white dark:ring-ink-950"
          >
            {badge}
          </span>
        )}
        <span className="sr-only" role="status" aria-live="polite">
          {count > 0 ? `${count} unread notifications` : ''}
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-2 top-16 z-[60] max-h-[calc(100vh-5rem)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gold-400/20 dark:bg-ink-900 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[24rem]"
        >
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-white/10">
            <h2 className="text-sm font-extrabold text-gray-900 dark:text-white">Notifications</h2>
            <button
              type="button"
              onClick={() => markAllRead()}
              disabled={count === 0}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-gold-700 hover:bg-gold-400/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 disabled:cursor-not-allowed disabled:opacity-40 dark:text-gold-300"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" /> Mark all as read
            </button>
          </div>

          <div className="max-h-[min(26rem,calc(100vh-14rem))] overflow-y-auto">
            {store.loading && store.items.length === 0 ? (
              <div className="space-y-3 p-4" role="status" aria-label="Loading notifications">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 shrink-0" rounded="rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-full" />
                      <Skeleton className="h-3 w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : store.items.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <BellOff className="mx-auto mb-2 h-8 w-8 text-gold-500/60" aria-hidden="true" />
                <p className="text-sm font-semibold text-gray-900 dark:text-white">You're all caught up</p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Replies, mentions and new followers show up here.</p>
              </div>
            ) : (
              <ul>
                {store.items.map((n) => (
                  <li key={n._id}>
                    <button
                      type="button"
                      onClick={() => onItem(n)}
                      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-gold-400/10 focus:outline-none focus-visible:bg-gold-400/10 ${
                        n.read ? '' : 'bg-gold-400/[0.07]'
                      }`}
                    >
                      <TypeIcon type={n.type} />
                      <span className="min-w-0 flex-1">
                        <span className={`line-clamp-2 text-sm ${n.read ? 'text-gray-600 dark:text-gray-400' : 'font-semibold text-gray-900 dark:text-white'}`}>
                          {n.message}
                        </span>
                        <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-500">{timeAgo(n.createdAt)}</span>
                      </span>
                      {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-gold-400" aria-label="Unread" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link
            to="/notifications"
            onClick={() => close()}
            className="block border-t border-gray-200 px-4 py-3 text-center text-sm font-bold text-gold-700 hover:bg-gold-400/10 focus:outline-none focus-visible:bg-gold-400/10 dark:border-white/10 dark:text-gold-300"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
