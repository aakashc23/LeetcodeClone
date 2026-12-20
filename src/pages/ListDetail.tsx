import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { ArrowDown, ArrowLeft, ArrowUp, Copy, Globe, Lock, Star, X, CopyPlus, BookOpen } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { API_URL } from '../config/api';
import { showError, showSuccess } from '../utils/toast';
import { Avatar } from '../components/discuss/shared';
import { Skeleton } from '../components/ux/Skeleton';
import { Card, PageShell, ProblemCard, ProblemRow, ProgressBar, authHeader, errMsg, ghostBtn, goldBtn } from '../components/lists/shared';

interface ListData {
  _id?: string; name: string; description?: string; isPublic?: boolean; isOwner: boolean; count: number; solvedCount: number;
  owner?: { username: string; avatar?: string | null }; problems: ProblemCard[]; updatedAt?: string;
}

const ListDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const isFav = id === 'favorites';
  const [data, setData] = useState<ListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await axios.get(`${API_URL}/lists/${id}`, token ? authHeader(token) : undefined);
      setData(isFav ? { ...r.data, isOwner: true, isPublic: false } : r.data); setMissing(false);
    } catch { setMissing(true); }
    finally { setLoading(false); }
  }, [id, token, isFav]);
  useEffect(() => { setLoading(true); load(); }, [load]);

  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/lists/${id}` : '';
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(shareUrl); showSuccess('Link copied'); }
    catch { showError('Could not copy. Select the link manually.'); }
  };

  const removeProblem = async (pid: string) => {
    if (!data) return;
    const prev = data;
    setData({ ...data, problems: data.problems.filter((p) => p._id !== pid), count: data.count - 1 });
    try {
      if (isFav) await axios.delete(`${API_URL}/lists/favorites/${pid}`, authHeader(token));
      else await axios.delete(`${API_URL}/lists/${id}/problems/${pid}`, authHeader(token));
    } catch (e) { showError(errMsg(e)); setData(prev); }
  };

  const move = async (i: number, dir: -1 | 1) => {
    if (!data) return; const j = i + dir; if (j < 0 || j >= data.problems.length) return;
    const arr = [...data.problems]; [arr[i], arr[j]] = [arr[j], arr[i]];
    const prev = data; setData({ ...data, problems: arr });
    try { await axios.patch(`${API_URL}/lists/${id}/order`, { problemIds: arr.map((p) => p._id) }, authHeader(token)); }
    catch (e) { showError(errMsg(e)); setData(prev); }
  };

  const setPublic = async (v: boolean) => {
    if (!data) return;
    try { await axios.patch(`${API_URL}/lists/${id}`, { isPublic: v }, authHeader(token)); setData({ ...data, isPublic: v }); }
    catch (e) { showError(errMsg(e)); }
  };

  const fork = async () => {
    try { const r = await axios.post(`${API_URL}/lists/${id}/fork`, {}, authHeader(token)); showSuccess('Saved a copy to your lists'); navigate(`/lists/${r.data._id}`); }
    catch (e) { showError(errMsg(e)); }
  };

  if (loading) return (
    <PageShell><div role="status" aria-label="Loading list"><Skeleton className="h-8 w-64" /><Skeleton className="mt-3 h-4 w-96 max-w-full" /><Skeleton className="mt-8 h-72 w-full" rounded="rounded-2xl" /></div></PageShell>
  );
  if (missing || !data) return (
    <PageShell>
      <Card className="mx-auto max-w-lg p-8 text-center">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">List not found</h1>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">It may have been deleted or made private by its owner.</p>
        <Link to={user ? '/lists' : '/problems'} className={`${goldBtn} mt-5`}>{user ? 'Back to my lists' : 'Browse problems'}</Link>
      </Card>
    </PageShell>
  );

  const pct = data.count ? Math.round((data.solvedCount / data.count) * 100) : 0;
  return (
    <PageShell>
      {user && <Link to="/lists" className="mb-4 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gold-600 dark:hover:text-gold-300"><ArrowLeft className="h-4 w-4" /> My lists</Link>}
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-3xl font-extrabold text-gray-900 dark:text-white">
            {isFav && <Star className="h-7 w-7 fill-gold-400 text-gold-500" />}<span className="break-words">{data.name}</span>
          </h1>
          {data.description && <p className="mt-2 max-w-2xl text-sm text-gray-600 dark:text-gray-400">{data.description}</p>}
          {data.owner && (
            <p className="mt-3 flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <Avatar name={data.owner.username} src={data.owner.avatar || undefined} ring={false} size="xs" />
              by <Link to={`/profile/${encodeURIComponent(data.owner.username)}`} className="font-semibold text-gray-900 dark:text-white hover:underline">{data.owner.username}</Link>
              {!isFav && (data.isPublic ? <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-300"><Globe className="h-3.5 w-3.5" /> Public</span> : <span className="inline-flex items-center gap-1"><Lock className="h-3.5 w-3.5" /> Private</span>)}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {data.isOwner && !isFav && (
            <button type="button" onClick={() => setPublic(!data.isPublic)} className={ghostBtn}>{data.isPublic ? <Lock className="h-4 w-4" /> : <Globe className="h-4 w-4" />}{data.isPublic ? 'Make private' : 'Make public'}</button>
          )}
          {data.isOwner && !isFav && !data.isPublic ? null : !isFav && (
            <button type="button" onClick={copyLink} className={ghostBtn} aria-label="Copy share link"><Copy className="h-4 w-4" /> Copy link</button>
          )}
          {!data.isOwner && (user
            ? <button type="button" onClick={fork} className={goldBtn}><CopyPlus className="h-4 w-4" /> Save a copy</button>
            : <Link to="/login" className={goldBtn}>Sign in to save a copy</Link>)}
        </div>
      </header>

      <Card className="mb-6 p-4">
        <div className="mb-2 flex items-center justify-between text-sm"><span className="font-semibold text-gray-900 dark:text-white">{data.solvedCount} / {data.count} solved</span><span className="text-gray-500">{pct}%</span></div>
        <ProgressBar value={data.solvedCount} total={data.count} label="List progress" />
        {data.isOwner && !isFav && data.isPublic && (
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-gray-100 dark:bg-white/5 px-3 py-2 text-xs text-gray-600 dark:text-gray-300">
            <span className="truncate" data-testid="share-url">{shareUrl}</span>
          </div>
        )}
      </Card>

      {data.problems.length === 0 ? (
        <Card className="p-8 text-center">
          <BookOpen className="mx-auto h-9 w-9 text-gold-500" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-gray-900 dark:text-white">{isFav ? 'No favorites yet' : 'This list is empty'}</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-gray-600 dark:text-gray-400">{data.isOwner ? 'Open any problem and use the Save button to add it here.' : 'Nothing has been added yet.'}</p>
          <Link to="/problems" className={`${goldBtn} mt-5`}>Browse problems</Link>
        </Card>
      ) : (
        <Card className="divide-y divide-gray-200/70 dark:divide-white/5 overflow-hidden">
          {data.problems.map((p, i) => (
            <ProblemRow key={p._id} p={p} action={data.isOwner ? (
              <div className="flex items-center">
                {!isFav && <>
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${p.title} up`} className="rounded p-1.5 text-gray-400 hover:text-gold-500 disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === data.problems.length - 1} aria-label={`Move ${p.title} down`} className="rounded p-1.5 text-gray-400 hover:text-gold-500 disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"><ArrowDown className="h-4 w-4" /></button>
                </>}
                <button type="button" onClick={() => removeProblem(p._id)} aria-label={`Remove ${p.title}`} className="rounded p-1.5 text-gray-400 hover:text-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"><X className="h-4 w-4" /></button>
              </div>
            ) : undefined} />
          ))}
        </Card>
      )}
    </PageShell>
  );
};

export default ListDetail;
