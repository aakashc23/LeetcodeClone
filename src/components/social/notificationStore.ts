import { useEffect, useSyncExternalStore } from 'react';
import axios from 'axios';
import { API_URL } from '../../config/api';

export interface NotificationItem {
  _id: string;
  type: 'comment' | 'mention' | 'upvote' | 'follow' | 'contest' | 'report_resolved' | 'system';
  message: string;
  link: string;
  read: boolean;
  count: number;
  createdAt: string;
  actor: { username: string; avatar: string } | null;
}

interface State {
  unreadCount: number;
  items: NotificationItem[];
  loading: boolean;
  loaded: boolean;
}

// One tiny module-level store shared by every <NotificationBell /> instance (it is mounted twice).
let state: State = { unreadCount: 0, items: [], loading: false, loaded: false };
const listeners = new Set<() => void>();
let token: string | null = null;
let refs = 0;
let timer: ReturnType<typeof setInterval> | null = null;

const emit = () => listeners.forEach((l) => l());
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  emit();
};
const auth = () => ({ headers: { Authorization: `Bearer ${token}` } });

export async function refreshCount() {
  if (!token) return;
  try {
    const { data } = await axios.get(`${API_URL}/notifications/unread-count`, auth());
    if (typeof data.unreadCount === 'number' && data.unreadCount !== state.unreadCount) {
      // A changed count means the cached preview list is stale.
      set({ unreadCount: data.unreadCount, loaded: false });
    }
  } catch {
    /* offline or logged out: keep the last known count */
  }
}

export async function loadLatest() {
  if (!token) return;
  set({ loading: true });
  try {
    const { data } = await axios.get(`${API_URL}/notifications?limit=8`, auth());
    set({ items: data.items || [], unreadCount: data.unreadCount ?? 0, loaded: true, loading: false });
  } catch {
    set({ loading: false });
  }
}

export async function markRead(ids: string[]) {
  if (!token || !ids.length) return;
  const unreadIds = state.items.filter((i) => ids.includes(i._id) && !i.read).length;
  set({
    items: state.items.map((i) => (ids.includes(i._id) ? { ...i, read: true } : i)),
    unreadCount: Math.max(0, state.unreadCount - unreadIds),
  });
  try {
    const { data } = await axios.post(`${API_URL}/notifications/read`, { ids }, auth());
    if (typeof data.unreadCount === 'number') set({ unreadCount: data.unreadCount });
  } catch {
    refreshCount();
  }
}

export async function markAllRead() {
  if (!token) return;
  set({ items: state.items.map((i) => ({ ...i, read: true })), unreadCount: 0 });
  try {
    await axios.post(`${API_URL}/notifications/read`, { all: true }, auth());
  } catch {
    refreshCount();
  }
}

/** Let other views (the full page) push a fresh unread count into the bell. */
export function setUnreadCount(n: number) {
  if (n !== state.unreadCount) set({ unreadCount: n, loaded: false });
}

const onVisible = () => {
  if (document.visibilityState === 'visible') refreshCount();
};
const onFocus = () => refreshCount();

function start() {
  refreshCount();
  timer = setInterval(() => {
    if (document.visibilityState === 'visible') refreshCount();
  }, 60_000);
  window.addEventListener('focus', onFocus);
  document.addEventListener('visibilitychange', onVisible);
}
function stop() {
  if (timer) clearInterval(timer);
  timer = null;
  window.removeEventListener('focus', onFocus);
  document.removeEventListener('visibilitychange', onVisible);
}

/** Subscribe a component to the store. Exactly one poller runs while at least one component is mounted. */
export function useNotificationStore(authToken: string | null | undefined): State {
  useEffect(() => {
    if (!authToken) return;
    if (token !== authToken) {
      token = authToken;
      state = { unreadCount: 0, items: [], loading: false, loaded: false };
      emit();
    }
    refs += 1;
    if (refs === 1) start();
    return () => {
      refs -= 1;
      if (refs === 0) {
        stop();
        token = null;
      }
    };
  }, [authToken]);

  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );
}
