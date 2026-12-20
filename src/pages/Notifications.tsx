import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Bell, BellOff, CheckCheck, Trash2, Loader2, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { API_URL } from '../config/api';
import { showError } from '../utils/toast';
import { SURFACE, timeAgo, fullDate } from '../components/discuss/shared';
import { Skeleton } from '../components/ux/Skeleton';
import { TypeIcon } from '../components/social/notificationMeta';
import { setUnreadCount, type NotificationItem } from '../components/social/notificationStore';

type Tab = 'all' | 'unread';

function groupOf(iso: string): 'Today' | 'This week' | 'Earlier' {
  const t = new Date(iso).getTime();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  if (t >= start.getTime()) return 'Today';
  if (t >= start.getTime() - 6 * 86400000) return 'This week';
  return 'Earlier';
}

const Notifications: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('all');
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const headers = useMemo(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token]);

  const load = useCallback(async (reset: boolean, from?: string | null) => {
    reset ? setLoading(true) : setLoadingMore(true);
    try {
      const qs = new URLSearchParams({ limit: '20' });
      if (tab === 'unread') qs.set('unread', '1');
      if (!reset && from) qs.set('cursor', from);
      const { data } = await axios.get(`${API_URL}/notifications?${qs}`, headers);
      setItems((prev) => (reset ? data.items : [...prev, ...data.items]));
      setCursor(data.nextCursor);
      setUnread(data.unreadCount);
      setUnreadCount(data.unreadCount);
    } catch {
      showError('Could not load notifications');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [tab, headers]);

  useEffect(() => {
    load(true);
  }, [load]);

  const open = async (n: NotificationItem) => {
    if (!n.read) {
      setItems((p) => p.map((i) => (i._id === n._id ? { ...i, read: true } : i)));
      setUnread((u) => Math.max(0, u - 1));
      axios.post(`${API_URL}/notifications/read`, { ids: [n._id] }, headers)
        .then((r) => setUnreadCount(r.data.unreadCount)).catch(() => {});
    }
    if (n.link) navigate(n.link);
  };

  const toggleRead = async (n: NotificationItem) => {
    if (n.read) return;
    setItems((p) => (tab === 'unread' ? p.filter((i) => i._id !== n._id) : p.map((i) => (i._id === n._id ? { ...i, read: true } : i))));
    setUnread((u) => Math.max(0, u - 1));
    try {
      const { data } = await axios.post(`${API_URL}/notifications/read`, { ids: [n._id] }, headers);
      setUnreadCount(data.unreadCount);
    } catch {
      showError('Could not update notification');
      load(true);
    }
  };

  const remove = async (n: NotificationItem) => {
    setItems((p) => p.filter((i) => i._id !== n._id));
    if (!n.read) setUnread((u) => Math.max(0, u - 1));
    try {
      const { data } = await axios.delete(`${API_URL}/notifications/${n._id}`, headers);
      setUnreadCount(data.unreadCount);
    } catch {
      showError('Could not delete notification');
      load(true);
    }
  };

  const markAll = async () => {
    try {
      await axios.post(`${API_URL}/notifications/read`, { all: true }, headers);
      setUnread(0);
      setUnreadCount(0);
      setItems((p) => (tab === 'unread' ? [] : p.map((i) => ({ ...i, read: true }))));
    } catch {
      showError('Could not mark all as read');
    }
  };

  const groups = useMemo(() => {
    const order = ['Today', 'This week', 'Earlier'] as const;
    return order
      .map((g) => ({ name: g, rows: items.filter((i) => groupOf(i.createdAt) === g) }))
      .filter((g) => g.rows.length);
  }, [items]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gold-50/60 via-transparent to-transparent dark:from-gold-400/[0.06]">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
              <Bell className="h-7 w-7 text-gold-500" aria-hidden="true" /> Notifications
            </h1>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              {unread > 0 ? `${unread} unread` : 'Replies, mentions, upvotes and new followers.'}
            </p>
          </div>
          <button
            type="button"
            onClick={markAll}
            disabled={unread === 0}
            className="btn-gold inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 dark:focus-visible:ring-offset-ink-950"
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" /> Mark all as read
          </button>
        </header>

        <div role="tablist" aria-label="Filter notifications" className="mb-5 inline-flex rounded-xl border border-gray-200 bg-white p-1 dark:border-white/10 dark:bg-ink-800/80">
          {(['all', 'unread'] as Tab[]).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold capitalize transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${
                tab === t ? 'bg-gold-400 text-ink-950' : 'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'
              }`}
            >
              {t}{t === 'unread' && unread > 0 ? ` (${unread > 99 ? '99+' : unread})` : ''}
            </button>
          ))}
        </div>

        {loading ? (
          <div className={`${SURFACE} divide-y divide-gray-100 dark:divide-white/5`} role="status" aria-label="Loading notifications">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-3 p-4">
                <Skeleton className="h-9 w-9 shrink-0" rounded="rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-3/4" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            ))}
          </div>
        ) : groups.length === 0 ? (
          <div className={`${SURFACE} px-6 py-16 text-center`}>
            <BellOff className="mx-auto mb-3 h-10 w-10 text-gold-500/60" aria-hidden="true" />
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {tab === 'unread' ? "You're all caught up" : 'No notifications yet'}
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-gray-600 dark:text-gray-400">
              {tab === 'unread'
                ? 'Nothing unread right now.'
                : 'Join a discussion or follow other solvers and activity will show up here.'}
            </p>
            {tab === 'all' && (
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button onClick={() => navigate('/top')} className="btn-gold rounded-xl px-4 py-2 text-sm">Browse discussions</button>
                <button onClick={() => navigate('/feed')} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:border-gold-500/50 dark:border-white/10 dark:text-gray-200">
                  <Users className="h-4 w-4" aria-hidden="true" /> Find people to follow
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {groups.map((g) => (
              <section key={g.name} aria-label={g.name}>
                <h2 className="mb-2 px-1 text-xs font-bold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">{g.name}</h2>
                <ul className={`${SURFACE} divide-y divide-gray-100 overflow-hidden dark:divide-white/5`}>
                  {g.rows.map((n) => (
                    <li key={n._id} className={`group flex items-start gap-3 p-3 sm:p-4 ${n.read ? '' : 'bg-gold-400/[0.07]'}`}>
                      <button
                        type="button"
                        onClick={() => open(n)}
                        className="flex min-w-0 flex-1 items-start gap-3 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
                      >
                        <TypeIcon type={n.type} />
                        <span className="min-w-0 flex-1">
                          <span className={`block text-sm ${n.read ? 'text-gray-600 dark:text-gray-400' : 'font-semibold text-gray-900 dark:text-white'}`}>
                            {n.message}
                          </span>
                          <time dateTime={n.createdAt} title={fullDate(n.createdAt)} className="mt-0.5 block text-xs text-gray-500">
                            {timeAgo(n.createdAt)}
                          </time>
                        </span>
                        {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-gold-400" aria-label="Unread" />}
                      </button>
                      <div className="flex shrink-0 items-center gap-0.5">
                        {!n.read && (
                          <button
                            type="button"
                            onClick={() => toggleRead(n)}
                            aria-label="Mark as read"
                            title="Mark as read"
                            className="rounded-lg p-2 text-gray-400 hover:bg-gold-400/15 hover:text-gold-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:hover:text-gold-300"
                          >
                            <CheckCheck className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => remove(n)}
                          aria-label="Delete notification"
                          title="Delete"
                          className="rounded-lg p-2 text-gray-400 hover:bg-red-500/10 hover:text-red-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {cursor && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => load(false, cursor)}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2 rounded-xl border border-gold-500/40 px-5 py-2 text-sm font-bold text-gold-700 hover:bg-gold-400/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 disabled:opacity-60 dark:text-gold-300"
                >
                  {loadingMore && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Load more
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
