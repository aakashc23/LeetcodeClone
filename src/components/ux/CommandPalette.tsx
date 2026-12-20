import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Code, MessageSquare, Trophy, Swords, Zap, Mic, Video, MessageCircle, Megaphone, User, Gift,
  Shield, Sun, Moon, Shuffle, LogOut, CornerDownLeft, Clock, FileCode2, Keyboard,
  GraduationCap, ListChecks, RotateCcw, Rss, Bell, Settings,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { API_URL } from '../../config/api';

type Section = 'Recent' | 'Navigate' | 'Actions' | 'Problems';
type StaticDef = Omit<Item, 'section'>;
interface Item {
  id: string;
  label: string;
  hint?: string;
  section: Section;
  icon: React.ReactNode;
  keywords?: string;
  shortcut?: string;
  path?: string;
  run?: () => void;
}

interface RecentEntry { id: string; label: string; path?: string; }
const RECENT_KEY = 'ct_cmdk_recent';
const readRecent = (): RecentEntry[] => {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').slice(0, 5); } catch { return []; }
};
const writeRecent = (e: RecentEntry) => {
  try {
    const next = [e, ...readRecent().filter((r) => r.id !== e.id)].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch { /* storage unavailable */ }
};

/** Subsequence fuzzy score: higher is better, -1 means no match. */
export const fuzzy = (query: string, text: string): number => {
  const q = query.toLowerCase().trim();
  if (!q) return 0;
  const t = text.toLowerCase();
  const idx = t.indexOf(q);
  if (idx !== -1) return 100 - idx + (idx === 0 ? 50 : 0) - (t.length - q.length) * 0.1;
  let ti = 0, score = 0, streak = 0;
  for (const ch of q) {
    const found = t.indexOf(ch, ti);
    if (found === -1) return -1;
    streak = found === ti ? streak + 1 : 0;
    score += 2 + streak * 3 - (found - ti) * 0.5;
    ti = found + 1;
  }
  return Math.max(score, 1);
};

const diffColor = (d?: string) =>
  d === 'Easy' ? 'text-emerald-600 dark:text-emerald-400'
  : d === 'Medium' ? 'text-amber-600 dark:text-yellow-400'
  : d === 'Hard' ? 'text-red-600 dark:text-red-400' : 'text-gray-500';

const CommandPalette: React.FC<{ onClose: () => void; onShowShortcuts: () => void }> = ({ onClose, onShowShortcuts }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [problems, setProblems] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  // Focus management: remember opener, restore on close.
  useEffect(() => {
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      previouslyFocused.current?.focus?.();
    };
  }, []);

  const go = useCallback((path: string) => navigate(path), [navigate]);

  const randomProblem = useCallback(async () => {
    try {
      const r = await fetch(`${API_URL}/problems?limit=100`);
      const data = await r.json();
      const list: any[] = data.problems || [];
      if (list.length) go(`/problems/${list[Math.floor(Math.random() * list.length)]._id}`);
      else go('/problems');
    } catch { go('/problems'); }
  }, [go]);

  const staticItems = useMemo<Item[]>(() => {
    const nav: StaticDef[] = [
      { id: 'nav:problems', label: 'Problems', hint: 'Browse and filter the problem set', icon: <Code />, path: '/problems', keywords: 'practice questions leetcode', shortcut: 'G P' },
      { id: 'nav:contest', label: 'Contests', hint: 'Compete in live contests', icon: <Trophy />, path: '/contest', keywords: 'compete rating', shortcut: 'G C' },
      { id: 'nav:discuss', label: 'Discuss', hint: 'Community discussions and insights', icon: <MessageSquare />, path: '/top', keywords: 'community forum top posts', shortcut: 'G D' },
      { id: 'nav:game', label: 'Game', hint: '1v1 coding battles', icon: <Swords />, path: '/game', keywords: 'battle duel 1v1 play' },
      { id: 'nav:rapidfire', label: 'Rapid Fire', hint: 'Fast-paced MCQ rounds', icon: <Zap />, path: '/rapidfire', keywords: 'quiz mcq speed' },
      { id: 'nav:interview', label: 'Interview', hint: 'AI mock interviews', icon: <Mic />, path: '/interview', keywords: 'ai mock hiring' },
      { id: 'nav:meet', label: 'Meet', hint: 'Live collaborative rooms', icon: <Video />, path: '/meet', keywords: 'video call room' },
      { id: 'nav:chat', label: 'Chat', hint: 'Message other coders', icon: <MessageCircle />, path: '/chats', keywords: 'messages dm' },
      { id: 'nav:announcements', label: 'Announcements', hint: 'Product and contest news', icon: <Megaphone />, path: '/announcements', keywords: 'news updates' },
      { id: 'nav:plans', label: 'Study plans', hint: 'Guided paths with progress tracking', icon: <GraduationCap />, path: '/study-plans', keywords: 'learn roadmap course path curriculum' },
    ];
    if (user) {
      nav.push(
        { id: 'nav:profile', label: 'Profile', hint: `Signed in as ${user.username}`, icon: <User />, path: `/profile/${user.username}`, keywords: 'account me stats' },
        { id: 'nav:redeem', label: 'Redeem', hint: 'Spend your coins', icon: <Gift />, path: '/redeem', keywords: 'coins rewards store' },
        { id: 'nav:lists', label: 'My lists', hint: 'Favorites and your problem lists', icon: <ListChecks />, path: '/lists', keywords: 'bookmarks favorites saved collection' },
        { id: 'nav:review', label: 'Review queue', hint: 'Revisit solved problems before you forget them', icon: <RotateCcw />, path: '/review', keywords: 'revision spaced repetition revise practice again' },
        { id: 'nav:feed', label: 'Following feed', hint: 'What the people you follow are up to', icon: <Rss />, path: '/feed', keywords: 'friends activity follow social' },
        { id: 'nav:notifications', label: 'Notifications', hint: 'Replies, mentions, upvotes and follows', icon: <Bell />, path: '/notifications', keywords: 'inbox alerts mentions' },
        { id: 'nav:settings', label: 'Settings', hint: 'Profile, password, preferences, your data', icon: <Settings />, path: '/settings', keywords: 'account preferences password privacy export delete' },
      );
      if (user.role === 'admin') nav.push({ id: 'nav:admin', label: 'Admin', hint: 'Admin dashboard', icon: <Shield />, path: '/admin', keywords: 'dashboard manage' });
    }
    const actions: StaticDef[] = [
      { id: 'act:theme', label: isDark ? 'Switch to light mode' : 'Switch to dark mode', icon: isDark ? <Sun /> : <Moon />, keywords: 'theme appearance toggle dark light', run: toggleTheme },
      { id: 'act:random', label: 'Pick a random problem', hint: 'Feeling lucky?', icon: <Shuffle />, keywords: 'surprise lucky', run: randomProblem },
      { id: 'act:shortcuts', label: 'Keyboard shortcuts', icon: <Keyboard />, keywords: 'help keys hotkeys', shortcut: '?', run: onShowShortcuts },
    ];
    if (user) actions.push({ id: 'act:logout', label: 'Log out', icon: <LogOut />, keywords: 'sign out', run: () => { logout(); navigate('/'); } });
    else actions.push({ id: 'act:login', label: 'Sign in', icon: <User />, keywords: 'log in', path: '/login' });
    return [...nav.map((n) => ({ ...n, section: 'Navigate' as const })), ...actions.map((a) => ({ ...a, section: 'Actions' as const }))];
  }, [user, isDark, toggleTheme, randomProblem, onShowShortcuts, logout, navigate]);

  // Debounced live problem search (existing /problems/search endpoint).
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setProblems([]); setSearching(false); return; }
    setSearching(true);
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const r = await fetch(`${API_URL}/problems/search?q=${encodeURIComponent(q)}&limit=8`, { signal: ctrl.signal });
        const data = r.ok ? await r.json() : { problems: [] };
        setProblems(data.problems || []);
      } catch (e: any) {
        if (e?.name !== 'AbortError') setProblems([]);
      } finally {
        if (!ctrl.signal.aborted) setSearching(false);
      }
    }, 220);
    return () => { window.clearTimeout(t); ctrl.abort(); };
  }, [query]);

  const items = useMemo<Item[]>(() => {
    const q = query.trim();
    if (!q) {
      const recents = readRecent()
        .map((r): Item | null => {
          const base = staticItems.find((s) => s.id === r.id);
          if (base) return { ...base, section: 'Recent' };
          if (r.path) return { id: r.id, label: r.label, path: r.path, section: 'Recent', icon: <Clock /> };
          return null;
        })
        .filter(Boolean) as Item[];
      const recentIds = new Set(recents.map((r) => r.id));
      return [...recents, ...staticItems.filter((s) => !recentIds.has(s.id))];
    }
    const scored = staticItems
      .map((s) => ({ s, sc: Math.max(fuzzy(q, s.label), fuzzy(q, s.keywords || '') - 20) }))
      .filter((x) => x.sc >= 0)
      .sort((a, b) => b.sc - a.sc);
    const probScored = problems
      .map((p) => ({ p, sc: fuzzy(q, p.title || '') }))
      .sort((a, b) => b.sc - a.sc);
    const probItems: Item[] = probScored.map(({ p }) => ({
      id: `prob:${p._id}`,
      label: `${p.serialNumber ? p.serialNumber + '. ' : ''}${p.title}`,
      hint: p.difficulty,
      section: 'Problems',
      icon: <FileCode2 />,
      path: `/problems/${p._id}`,
    }));
    const staticList = scored.map((x) => x.s);
    // Strong title match -> problems group leads, otherwise pages/actions lead.
    const probFirst = probScored.length > 0 && probScored[0].sc >= (scored[0]?.sc ?? -1);
    const merged = probFirst ? [...probItems, ...staticList] : [...staticList, ...probItems];
    // Keep each section contiguous so the flat keyboard index matches what is drawn.
    const order = Array.from(new Set(merged.map((m) => m.section)));
    return order.flatMap((sec) => merged.filter((m) => m.section === sec));
  }, [query, staticItems, problems]);

  useEffect(() => { setActive(0); }, [query]);
  useEffect(() => { if (active >= items.length) setActive(Math.max(0, items.length - 1)); }, [items.length, active]);
  useEffect(() => {
    document.getElementById(`cmdk-opt-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const choose = useCallback((item?: Item) => {
    if (!item) return;
    const rid = item.id.startsWith('act:') ? null : item.id;
    if (rid && item.path) writeRecent({ id: item.id, label: item.label, path: item.path });
    else if (item.id.startsWith('act:') && item.id !== 'act:logout') writeRecent({ id: item.id, label: item.label });
    onClose();
    if (item.run) item.run();
    else if (item.path) go(item.path);
  }, [go, onClose]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (items.length ? (a + 1) % items.length : 0)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (items.length ? (a - 1 + items.length) % items.length : 0)); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(Math.max(0, items.length - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(items[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); }
    else if (e.key === 'Tab') {
      // Focus trap: keep focus on the input (the only tabbable control).
      e.preventDefault();
      inputRef.current?.focus();
    }
  };

  // Group for rendering while keeping a flat index for navigation.
  const groups: { name: string; entries: { item: Item; index: number }[] }[] = [];
  items.forEach((item, index) => {
    let g = groups.find((x) => x.name === item.section);
    if (!g) { g = { name: item.section, entries: [] }; groups.push(g); }
    g.entries.push({ item, index });
  });

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center px-3 pt-[12vh] sm:pt-[15vh]" onKeyDown={onKeyDown}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm ct-fade-in" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-gray-200 dark:border-yellow-400/20 bg-white dark:bg-ink-900 shadow-2xl dark:shadow-[0_30px_80px_-20px_rgba(245,197,24,0.18)] ct-pop-in"
      >
        <div className="flex items-center gap-3 px-4 border-b border-gray-200 dark:border-white/10">
          <Search className="h-5 w-5 text-gray-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdk-list"
            aria-activedescendant={items.length ? `cmdk-opt-${active}` : undefined}
            aria-autocomplete="list"
            aria-label="Search commands and problems"
            placeholder="Search problems, pages and actions..."
            className="flex-1 h-14 bg-transparent outline-none focus:outline-none focus-visible:outline-none border-0 focus:border-0 focus:ring-0 text-base text-gray-900 dark:text-gray-100 placeholder:text-gray-400"
            style={{ outline: 'none', boxShadow: 'none', border: 0 }}
            autoComplete="off"
            spellCheck={false}
          />
          {searching && <div className="gold-spinner h-4 w-4" style={{ borderWidth: 2 }} aria-label="Searching" />}
          <kbd className="hidden sm:inline-flex ct-kbd">Esc</kbd>
        </div>

        <div id="cmdk-list" ref={listRef} role="listbox" aria-label="Results" className="max-h-[52vh] overflow-y-auto p-2">
          {items.length === 0 && !searching && (
            <div className="px-4 py-10 text-center text-sm text-gray-500">
              No results for <span className="font-semibold text-gray-800 dark:text-gray-200">&ldquo;{query}&rdquo;</span>
            </div>
          )}
          {groups.map((g) => (
            <div key={g.name} role="group" aria-label={g.name} className="mb-1">
              <div className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-500">{g.name}</div>
              {g.entries.map(({ item, index }) => {
                const sel = index === active;
                return (
                  <div
                    key={item.id + index}
                    id={`cmdk-opt-${index}`}
                    role="option"
                    aria-selected={sel}
                    onMouseMove={() => active !== index && setActive(index)}
                    onClick={() => choose(item)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer text-sm ${
                      sel ? 'bg-yellow-400/15 text-gray-900 dark:text-white ring-1 ring-yellow-500/30' : 'text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <span className={`h-4 w-4 shrink-0 [&>svg]:h-4 [&>svg]:w-4 ${sel ? 'text-yellow-600 dark:text-yellow-400' : 'text-gray-400'}`}>{item.icon}</span>
                    <span className="flex-1 truncate font-medium">{item.label}</span>
                    {item.section === 'Problems'
                      ? <span className={`text-xs font-semibold ${diffColor(item.hint)}`}>{item.hint}</span>
                      : item.hint && <span className="hidden sm:inline text-xs text-gray-500 truncate max-w-[40%]">{item.hint}</span>}
                    {item.shortcut && <kbd className="hidden sm:inline-flex ct-kbd">{item.shortcut}</kbd>}
                    {sel && <CornerDownLeft className="h-3.5 w-3.5 text-yellow-600 dark:text-yellow-400 shrink-0" aria-hidden="true" />}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <div className="hidden sm:flex items-center gap-4 px-4 py-2.5 border-t border-gray-200 dark:border-white/10 text-xs text-gray-500 bg-gray-50/70 dark:bg-black/30">
          <span className="inline-flex items-center gap-1.5"><kbd className="ct-kbd">&uarr;</kbd><kbd className="ct-kbd">&darr;</kbd> navigate</span>
          <span className="inline-flex items-center gap-1.5"><kbd className="ct-kbd">&crarr;</kbd> select</span>
          <span className="inline-flex items-center gap-1.5"><kbd className="ct-kbd">esc</kbd> close</span>
          <span className="ml-auto" aria-live="polite">{searching ? 'Searching...' : `${items.length} result${items.length === 1 ? '' : 's'}`}</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
