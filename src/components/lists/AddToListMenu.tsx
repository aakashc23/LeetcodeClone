import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Bookmark, Check, ListPlus, Plus, Star } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { API_URL } from '../../config/api';
import { showError, showSuccess } from '../../utils/toast';
import { authHeader, errMsg } from './shared';

interface Containing { favorited: boolean; lists: { _id: string; name: string; contains: boolean }[]; canCreate: boolean }

/** Button + popover to favorite a problem and add/remove it from the user's lists. */
/** Fired on window whenever a problem is (un)favorited, so other widgets on the page stay in sync. */
export const FAVORITE_EVENT = 'ct:favorite-changed';

const AddToListMenu: React.FC<{ problemId: string; compact?: boolean }> = ({ problemId, compact = false }) => {
  const { user, token } = useAuth();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<Containing | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await axios.get(`${API_URL}/lists/containing/${problemId}`, authHeader(token));
      setData(r.data);
    } catch (e) { showError(errMsg(e, 'Could not load your lists')); }
    finally { setLoading(false); }
  }, [problemId, token]);

  useEffect(() => { if (open && user) load(); }, [open, user, load]);
  useEffect(() => { setData(null); setOpen(false); }, [problemId]);
  useEffect(() => {
    const onFav = (e: Event) => {
      const d = (e as CustomEvent<{ problemId: string; favorited: boolean }>).detail;
      if (d?.problemId === problemId) setData((cur) => (cur ? { ...cur, favorited: d.favorited } : cur));
    };
    window.addEventListener(FAVORITE_EVENT, onFav);
    return () => window.removeEventListener(FAVORITE_EVENT, onFav);
  }, [problemId]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown); document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const toggleFav = async () => {
    if (!data) return; setBusy('fav');
    try {
      if (data.favorited) await axios.delete(`${API_URL}/lists/favorites/${problemId}`, authHeader(token));
      else await axios.put(`${API_URL}/lists/favorites/${problemId}`, {}, authHeader(token));
      setData({ ...data, favorited: !data.favorited });
      window.dispatchEvent(new CustomEvent(FAVORITE_EVENT, { detail: { problemId, favorited: !data.favorited } }));
    } catch (e) { showError(errMsg(e)); } finally { setBusy(null); }
  };

  const toggleList = async (id: string, contains: boolean) => {
    if (!data) return; setBusy(id);
    try {
      if (contains) await axios.delete(`${API_URL}/lists/${id}/problems/${problemId}`, authHeader(token));
      else await axios.post(`${API_URL}/lists/${id}/problems`, { problemId }, authHeader(token));
      setData({ ...data, lists: data.lists.map((l) => (l._id === id ? { ...l, contains: !contains } : l)) });
    } catch (e) { showError(errMsg(e)); } finally { setBusy(null); }
  };

  const create = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!data || !newName.trim()) return; setCreating(true);
    try {
      const r = await axios.post(`${API_URL}/lists`, { name: newName.trim() }, authHeader(token));
      await axios.post(`${API_URL}/lists/${r.data._id}/problems`, { problemId }, authHeader(token));
      setData({ ...data, lists: [{ _id: r.data._id, name: r.data.name, contains: true }, ...data.lists] });
      setNewName(''); showSuccess(`Added to "${r.data.name}"`);
    } catch (e) { showError(errMsg(e)); } finally { setCreating(false); }
  };

  const saved = !!data && (data.favorited || data.lists.some((l) => l.contains));
  const label = 'Save to list';
  return (
    <div ref={wrap} className="relative inline-block">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="dialog" aria-expanded={open} aria-label={label} title={label}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-gray-300 dark:border-white/15 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${compact ? 'p-2' : 'px-3 py-2 text-sm font-medium'}`}>
        {saved ? <Bookmark className="h-4 w-4 fill-gold-400 text-gold-500" /> : <ListPlus className="h-4 w-4" />}
        {!compact && <span>Save</span>}
      </button>
      {open && (
        <div role="dialog" aria-label="Add to list" className="absolute right-0 z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-gray-200 dark:border-gold-400/20 bg-white dark:bg-ink-900 p-2 shadow-2xl">
          {!user ? (
            <div className="p-3 text-sm text-gray-600 dark:text-gray-300">
              <Link to="/login" className="font-semibold text-gold-700 dark:text-gold-300 hover:underline">Sign in</Link> to favorite problems and build your own lists.
            </div>
          ) : loading && !data ? (
            <div className="space-y-2 p-2" role="status" aria-label="Loading">{[0, 1, 2].map((i) => <div key={i} className="ct-skeleton h-8 rounded-lg" />)}</div>
          ) : data ? (
            <>
              <button type="button" onClick={toggleFav} disabled={busy === 'fav'} aria-pressed={data.favorited}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-gray-800 dark:text-gray-100 hover:bg-gold-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">
                <Star className={`h-4 w-4 ${data.favorited ? 'fill-gold-400 text-gold-500' : 'text-gray-400'}`} />
                <span className="flex-1">Favorites</span>
                {data.favorited && <Check className="h-4 w-4 text-gold-500" />}
              </button>
              <div className="my-1 border-t border-gray-200 dark:border-white/10" />
              <div className="max-h-52 overflow-y-auto" role="group" aria-label="Your lists">
                {data.lists.length === 0 && <p className="px-2.5 py-2 text-xs text-gray-500 dark:text-gray-400">You have no lists yet. Create one below.</p>}
                {data.lists.map((l) => (
                  <label key={l._id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-gray-800 dark:text-gray-100 hover:bg-gold-400/10 focus-within:ring-2 focus-within:ring-gold-400">
                    <input type="checkbox" className="h-4 w-4 accent-yellow-500" checked={l.contains} disabled={busy === l._id} onChange={() => toggleList(l._id, l.contains)} />
                    <span className="truncate">{l.name}</span>
                  </label>
                ))}
              </div>
              {data.canCreate ? (
                <form onSubmit={create} className="mt-1 flex gap-1.5 border-t border-gray-200 dark:border-white/10 pt-2">
                  <input value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={60} placeholder="New list name" aria-label="New list name"
                    className="min-w-0 flex-1 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-ink-950 px-2.5 py-1.5 text-sm text-gray-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400" />
                  <button type="submit" disabled={creating || !newName.trim()} aria-label="Create list and add problem" className="btn-gold rounded-lg px-2.5 disabled:opacity-50"><Plus className="h-4 w-4" /></button>
                </form>
              ) : <p className="px-2.5 pt-2 text-xs text-gray-500">List limit reached.</p>}
              <Link to="/lists" className="mt-1 block rounded-lg px-2.5 py-1.5 text-xs text-gray-500 hover:text-gold-600 dark:hover:text-gold-300">Manage lists</Link>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
};

export default AddToListMenu;
