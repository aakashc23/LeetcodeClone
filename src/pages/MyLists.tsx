import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BookOpen, Globe, Lock, Plus, Star, Trash2, Pencil, ListChecks, Map } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { API_URL } from '../config/api';
import { showError, showSuccess } from '../utils/toast';
import { timeAgo } from '../components/discuss/shared';
import { Skeleton } from '../components/ux/Skeleton';
import { Card, Modal, PageShell, ProgressBar, authHeader, errMsg, ghostBtn, goldBtn, inputCls } from '../components/lists/shared';

interface ListSummary { _id: string; name: string; description: string; isPublic: boolean; count: number; solvedCount: number; updatedAt: string }
interface Fav { count: number; solvedCount: number }

const MyLists: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [lists, setLists] = useState<ListSummary[]>([]);
  const [fav, setFav] = useState<Fav>({ count: 0, solvedCount: 0 });
  const [limit, setLimit] = useState(50);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ListSummary | 'new' | null>(null);
  const [deleting, setDeleting] = useState<ListSummary | null>(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await axios.get(`${API_URL}/lists`, authHeader(token));
      setLists(r.data.lists); setFav(r.data.favorites); setLimit(r.data.limit);
    } catch (e) { showError(errMsg(e, 'Could not load your lists')); }
    finally { setLoading(false); }
  }, [token]);
  useEffect(() => { load(); }, [load]);

  const openEditor = (l: ListSummary | 'new') => {
    setEditing(l);
    setName(l === 'new' ? '' : l.name); setDesc(l === 'new' ? '' : l.description); setIsPublic(l === 'new' ? false : l.isPublic);
  };

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!name.trim() || !editing) return; setSaving(true);
    try {
      if (editing === 'new') {
        const r = await axios.post(`${API_URL}/lists`, { name: name.trim(), description: desc.trim(), isPublic }, authHeader(token));
        showSuccess('List created'); setEditing(null); navigate(`/lists/${r.data._id}`);
      } else {
        await axios.patch(`${API_URL}/lists/${editing._id}`, { name: name.trim(), description: desc.trim(), isPublic }, authHeader(token));
        showSuccess('List updated'); setEditing(null); load();
      }
    } catch (e) { showError(errMsg(e)); } finally { setSaving(false); }
  };

  const togglePublic = async (l: ListSummary) => {
    setLists((ls) => ls.map((x) => (x._id === l._id ? { ...x, isPublic: !l.isPublic } : x)));
    try { await axios.patch(`${API_URL}/lists/${l._id}`, { isPublic: !l.isPublic }, authHeader(token)); }
    catch (e) { showError(errMsg(e)); load(); }
  };

  const remove = async () => {
    if (!deleting) return;
    try { await axios.delete(`${API_URL}/lists/${deleting._id}`, authHeader(token)); showSuccess('List deleted'); setDeleting(null); load(); }
    catch (e) { showError(errMsg(e)); }
  };

  return (
    <PageShell>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">My <span className="text-gold-gradient">Lists</span></h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Organise practice your way. Favorites, interview prep, weak spots: keep them in one place.</p>
        </div>
        <button type="button" onClick={() => openEditor('new')} disabled={lists.length >= limit} className={goldBtn}><Plus className="h-4 w-4" /> New list</button>
      </header>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading lists">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-40 w-full" rounded="rounded-2xl" />)}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link to="/lists/favorites" className="card-gold group rounded-2xl bg-gradient-to-br from-gold-400/15 to-transparent bg-white dark:bg-ink-900/70 p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-400/20 text-gold-600 dark:text-gold-300"><Star className="h-5 w-5 fill-current" /></span>
              <div><h2 className="font-bold text-gray-900 dark:text-white">Favorites</h2><p className="text-xs text-gray-500 dark:text-gray-400">Your starred problems</p></div>
            </div>
            <div className="mt-5 flex items-center justify-between text-xs text-gray-600 dark:text-gray-300"><span>{fav.count} problem{fav.count === 1 ? '' : 's'}</span><span>{fav.solvedCount} solved</span></div>
            <div className="mt-2"><ProgressBar value={fav.solvedCount} total={fav.count} label="Favorites solved" /></div>
          </Link>

          {lists.map((l) => (
            <Card key={l._id} className="card-gold flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <Link to={`/lists/${l._id}`} className="min-w-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">
                  <h2 className="truncate font-bold text-gray-900 dark:text-white hover:text-gold-600 dark:hover:text-gold-300">{l.name}</h2>
                </Link>
                <button type="button" onClick={() => togglePublic(l)} aria-label={l.isPublic ? `${l.name} is public. Make private` : `${l.name} is private. Make public`}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${l.isPublic ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'border-gray-300 dark:border-white/15 text-gray-600 dark:text-gray-300'}`}>
                  {l.isPublic ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}{l.isPublic ? 'Public' : 'Private'}
                </button>
              </div>
              <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-gray-600 dark:text-gray-400">{l.description || 'No description'}</p>
              <div className="mt-3 flex items-center justify-between text-xs text-gray-600 dark:text-gray-300"><span>{l.count} problem{l.count === 1 ? '' : 's'}</span><span>{l.solvedCount} solved</span></div>
              <div className="mt-2"><ProgressBar value={l.solvedCount} total={l.count} label={`${l.name} progress`} /></div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-gray-400">Updated {timeAgo(l.updatedAt)}</span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => openEditor(l)} aria-label={`Edit ${l.name}`} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"><Pencil className="h-4 w-4" /></button>
                  <button type="button" onClick={() => setDeleting(l)} aria-label={`Delete ${l.name}`} className="rounded-lg p-2 text-gray-500 hover:bg-red-500/10 hover:text-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!loading && lists.length === 0 && (
        <Card className="mt-6 p-8 text-center">
          <ListChecks className="mx-auto h-10 w-10 text-gold-500" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-gray-900 dark:text-white">Build your first list</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-gray-600 dark:text-gray-400">Use the Save button on any problem to add it to a list, or create an empty one now. Not sure where to start?</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link to="/problems" className={goldBtn}><BookOpen className="h-4 w-4" /> Browse problems</Link>
            <Link to="/study-plans" className={ghostBtn}><Map className="h-4 w-4" /> Explore study plans</Link>
          </div>
        </Card>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Create a list' : 'Edit list'}>
        <form onSubmit={save} className="space-y-3">
          <div><label htmlFor="ln" className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">Name</label>
            <input id="ln" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required placeholder="e.g. Weak spots" /></div>
          <div><label htmlFor="ld" className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">Description (optional)</label>
            <textarea id="ld" className={inputCls} rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={500} placeholder="What is this list for?" /></div>
          <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200"><input type="checkbox" className="h-4 w-4 accent-yellow-500" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} /> Public (anyone with the link can view)</label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditing(null)} className={ghostBtn}>Cancel</button>
            <button type="submit" disabled={saving || !name.trim()} className={goldBtn}>{editing === 'new' ? 'Create' : 'Save'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Delete list?">
        <p className="text-sm text-gray-600 dark:text-gray-300">"{deleting?.name}" will be permanently deleted. Problems themselves are not affected.</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setDeleting(null)} className={ghostBtn}>Cancel</button>
          <button type="button" onClick={remove} className="inline-flex items-center rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400">Delete</button>
        </div>
      </Modal>
    </PageShell>
  );
};

export default MyLists;
