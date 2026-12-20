import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Search, Plus, MessageSquare, Pin, Lock, Flame, Clock, ThumbsUp, X, Sparkles, Lightbulb,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { API_URL } from '../config/api';
import { showError, showSuccess } from '../utils/toast';
import {
  AuthorChip, DIFFICULTY_STYLES, Skeleton, SURFACE, timeAgo, fullDate,
} from '../components/discuss/shared';
import VoteBox from '../components/discuss/VoteBox';
import Composer from '../components/discuss/Composer';
import { plainExcerpt } from '../components/discuss/plain';

type SortKey = 'hot' | 'new' | 'top' | 'comments';

interface DiscussionItem {
  _id: string;
  title: string;
  content: string;
  excerpt?: string;
  author: { _id?: string; username: string; ratings?: { contestRating?: number } } | null;
  tags: string[];
  upvotes: string[];
  downvotes: string[];
  comments: unknown[];
  commentCount?: number;
  isPinned: boolean;
  isLocked: boolean;
  createdAt: string;
  problem?: { _id: string; title: string; difficulty?: string } | null;
}

const SORTS: { key: SortKey; label: string; icon: React.ElementType }[] = [
  { key: 'hot', label: 'Hot', icon: Flame },
  { key: 'new', label: 'Newest', icon: Clock },
  { key: 'top', label: 'Most Voted', icon: ThumbsUp },
  { key: 'comments', label: 'Most Commented', icon: MessageSquare },
];

const PAGE_SIZE = 12;

const Discussion: React.FC = () => {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<DiscussionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [sort, setSort] = useState<SortKey>('hot');
  const [tag, setTag] = useState('');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [tags, setTags] = useState<{ tag: string; count: number }[]>([]);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({ title: '', content: '', tags: '' });
  const reqId = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    axios.get(`${API_URL}/discussion/tags`).then((r) => setTags(r.data?.tags || [])).catch(() => {});
  }, []);

  const fetchPage = useCallback(async (pageNum: number, append: boolean) => {
    const id = ++reqId.current;
    try {
      if (append) setLoadingMore(true); else setLoading(true);
      const params = new URLSearchParams({ page: String(pageNum), limit: String(PAGE_SIZE), sort });
      if (tag) params.set('tag', tag);
      if (debouncedQuery) params.set('q', debouncedQuery);
      const res = await axios.get(`${API_URL}/discussion?${params}`);
      if (id !== reqId.current) return; // stale
      const list: DiscussionItem[] = (res.data.discussions || []).filter((d: DiscussionItem) => d && d.author);
      setItems((prev) => (append ? [...prev, ...list.filter((d) => !prev.some((p) => p._id === d._id))] : list));
      setTotalPages(res.data.totalPages || 1);
      setTotal(res.data.total || 0);
      setPage(pageNum);
    } catch {
      if (id === reqId.current) showError('Error fetching discussions');
    } finally {
      if (id === reqId.current) { setLoading(false); setLoadingMore(false); }
    }
  }, [sort, tag, debouncedQuery]);

  useEffect(() => { fetchPage(1, false); }, [fetchPage]);

  const handleVote = async (d: DiscussionItem, type: 'up' | 'down') => {
    if (!user || !token) return;
    setVotingId(d._id);
    try {
      const res = await axios.post(`${API_URL}/discussion/${d._id}/vote`, { type }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const without = (arr: string[]) => arr.filter((x) => String(x) !== user.id);
      setItems((prev) => prev.map((p) => (p._id !== d._id ? p : {
        ...p,
        upvotes: res.data.userUpvoted ? [...without(p.upvotes), user.id] : without(p.upvotes),
        downvotes: res.data.userDownvoted ? [...without(p.downvotes), user.id] : without(p.downvotes),
      })));
    } catch {
      showError('Error voting');
    } finally {
      setVotingId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !token || creating) return;
    setCreating(true);
    try {
      const res = await axios.post(`${API_URL}/discussion`, {
        title: draft.title.trim(),
        content: draft.content,
        tags: draft.tags.split(',').map((t) => t.trim()).filter(Boolean),
      }, { headers: { Authorization: `Bearer ${token}` } });
      showSuccess('Discussion posted');
      setDraft({ title: '', content: '', tags: '' });
      setShowCreate(false);
      navigate(`/top/${res.data._id}`);
    } catch {
      showError('Error creating discussion');
    } finally {
      setCreating(false);
    }
  };

  const pinned = items.filter((d) => d.isPinned);
  const regular = items.filter((d) => !d.isPinned);
  const filtering = !!(tag || debouncedQuery);

  const renderRow = (d: DiscussionItem) => {
    const score = d.upvotes.length - d.downvotes.length;
    const upvoted = !!user && d.upvotes.some((v) => String(v) === user.id);
    const downvoted = !!user && d.downvotes.some((v) => String(v) === user.id);
    const comments = d.commentCount ?? d.comments.length;
    return (
      <article
        key={d._id}
        className={`group relative flex gap-3 rounded-2xl border p-4 transition-all duration-200 sm:gap-4 sm:p-5
          hover:-translate-y-0.5 hover:border-gold-500/50 hover:shadow-[0_12px_40px_-16px_rgba(245,197,24,0.35)]
          ${d.isPinned
            ? 'border-gold-500/40 bg-gradient-to-br from-gold-50 to-white dark:from-gold-400/[0.07] dark:to-ink-800/80'
            : 'border-gray-200 bg-white dark:border-white/10 dark:bg-ink-800/80'}`}
      >
        <div className="relative z-10 shrink-0 pt-0.5">
          <VoteBox
            score={score}
            upvoted={upvoted}
            downvoted={downvoted}
            disabled={!user}
            loading={votingId === d._id}
            onVote={(t) => handleVote(d, t)}
            size="sm"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-2 empty:hidden">
            {d.isPinned && (
              <span className="inline-flex items-center gap-1 rounded-full border border-gold-500/40 bg-gold-400/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-gold-800 dark:text-gold-300">
                <Pin className="h-3 w-3" /> Pinned
              </span>
            )}
            {d.problem && (
              <Link
                to={`/problems/${d.problem._id}`}
                className="relative z-10 inline-flex max-w-full items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                title={`Approaches for ${d.problem.title}`}
              >
                <Lightbulb className="h-3 w-3 shrink-0" />
                <span>Approaches</span>
                <span className="truncate font-medium normal-case tracking-normal opacity-80">· {d.problem.title}</span>
              </Link>
            )}
            {d.isLocked && <Lock className="h-3.5 w-3.5 text-red-500" aria-label="Locked" />}
          </div>
          <h3 className="text-base font-bold leading-snug text-gray-900 sm:text-lg dark:text-gray-50">
            <Link to={`/top/${d._id}`} className="after:absolute after:inset-0 after:content-[''] hover:text-gold-700 focus-visible:outline-none dark:hover:text-gold-300">
              {d.title}
            </Link>
          </h3>
          <p className="mt-1 line-clamp-2 text-sm text-gray-600 dark:text-gray-400">
            {plainExcerpt(d.excerpt ?? d.content, 220)}
          </p>
          {d.tags.length > 0 && (
            <div className="relative z-10 mt-2.5 flex flex-wrap gap-1.5">
              {d.tags.slice(0, 5).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTag(t)}
                  className="rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-xs font-medium text-gray-600 transition-colors hover:border-gold-500/50 hover:bg-gold-400/10 hover:text-gold-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-300 dark:hover:text-gold-300"
                >
                  {t}
                </button>
              ))}
            </div>
          )}
          <div className="relative z-10 mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-500 dark:text-gray-400">
            {d.author && <AuthorChip username={d.author.username} rating={d.author.ratings?.contestRating} />}
            <time dateTime={d.createdAt} title={fullDate(d.createdAt)}>{timeAgo(d.createdAt)}</time>
            <span className="inline-flex items-center gap-1" aria-label={`${comments} comments`}>
              <MessageSquare className="h-3.5 w-3.5" /> {comments}
            </span>
            {d.problem?.difficulty && (
              <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${DIFFICULTY_STYLES[d.problem.difficulty] || ''}`}>
                {d.problem.difficulty}
              </span>
            )}
          </div>
        </div>
      </article>
    );
  };

  const field =
    'w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/30 dark:border-white/15 dark:bg-ink-900 dark:text-gray-100';

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-gold-50/60 via-transparent to-transparent dark:from-gold-400/[0.06]">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-gold-700 dark:text-gold-400">
              <Sparkles className="h-3.5 w-3.5" /> Community
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-4xl">Discussions</h1>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Share approaches, ask questions and learn from the best solvers.
            </p>
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => setShowCreate((s) => !s)}
              aria-expanded={showCreate}
              className="btn-gold inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
            >
              {showCreate ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showCreate ? 'Close' : 'New Discussion'}
            </button>
          ) : (
            <Link to="/login" className="text-sm font-semibold text-gold-700 hover:underline dark:text-gold-300">
              Log in to start a discussion
            </Link>
          )}
        </header>

        {/* Create form */}
        {showCreate && user && (
          <form onSubmit={handleCreate} className={`${SURFACE} mb-6 space-y-4 p-5 sm:p-6`} aria-label="Create discussion">
            <div>
              <label htmlFor="d-title" className="mb-1.5 block text-sm font-semibold text-gray-800 dark:text-gray-200">Title</label>
              <input
                id="d-title"
                className={field}
                placeholder="e.g. Two Pointers: O(n) approach for 3Sum"
                value={draft.title}
                maxLength={160}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                required
              />
            </div>
            <div>
              <span className="mb-1.5 block text-sm font-semibold text-gray-800 dark:text-gray-200">Content</span>
              <Composer
                id="d-content"
                label="Content"
                value={draft.content}
                onChange={(v) => setDraft({ ...draft, content: v })}
                placeholder="Describe your approach. Use ``` for code blocks."
                rows={8}
                required
              />
            </div>
            <div>
              <label htmlFor="d-tags" className="mb-1.5 block text-sm font-semibold text-gray-800 dark:text-gray-200">Tags</label>
              <input
                id="d-tags"
                className={field}
                placeholder="comma separated: arrays, dp, interview"
                value={draft.tags}
                onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreate(false)} className="rounded-xl px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5">
                Cancel
              </button>
              <button type="submit" disabled={creating} className="btn-gold rounded-xl px-5 py-2 text-sm disabled:opacity-60">
                {creating ? 'Posting…' : 'Post Discussion'}
              </button>
            </div>
          </form>
        )}

        {/* Toolbar */}
        <div className={`${SURFACE} mb-5 space-y-4 p-4`}>
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <label htmlFor="d-search" className="sr-only">Search discussions</label>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="d-search"
                type="search"
                className={`${field} pl-10`}
                placeholder="Search discussions, tags or content…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div role="tablist" aria-label="Sort discussions" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5 md:pb-0">
              {SORTS.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  role="tab"
                  type="button"
                  aria-selected={sort === key}
                  onClick={() => setSort(key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ${
                    sort === key
                      ? 'bg-gold-400 text-ink-950 shadow-gold-sm'
                      : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <Icon className="h-4 w-4" /> {label}
                </button>
              ))}
            </div>
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by tag">
              <button
                type="button"
                aria-pressed={!tag}
                onClick={() => setTag('')}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  !tag ? 'border-gold-500 bg-gold-400/20 text-gold-800 dark:text-gold-300' : 'border-gray-200 text-gray-600 hover:border-gold-500/50 dark:border-white/10 dark:text-gray-300'
                }`}
              >
                All
              </button>
              {tags.slice(0, 14).map((t) => (
                <button
                  key={t.tag}
                  type="button"
                  aria-pressed={tag === t.tag}
                  onClick={() => setTag(tag === t.tag ? '' : t.tag)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    tag === t.tag ? 'border-gold-500 bg-gold-400/20 text-gold-800 dark:text-gold-300' : 'border-gray-200 text-gray-600 hover:border-gold-500/50 hover:text-gold-800 dark:border-white/10 dark:text-gray-300 dark:hover:text-gold-300'
                  }`}
                >
                  {t.tag} <span className="opacity-60">{t.count}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* List */}
        {loading ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading discussions">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className={`${SURFACE} flex gap-4 p-5`}>
                <Skeleton className="h-16 w-7" />
                <div className="flex-1 space-y-2.5">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-6 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className={`${SURFACE} px-6 py-16 text-center`}>
            <MessageSquare className="mx-auto mb-4 h-12 w-12 text-gold-500/60" />
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {filtering ? 'No discussions match your filters' : 'No discussions yet'}
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-gray-600 dark:text-gray-400">
              {filtering ? 'Try a different search term or clear the tag filter.' : 'Be the first to share an approach or ask a question.'}
            </p>
            {filtering && (
              <button type="button" onClick={() => { setTag(''); setQuery(''); }} className="mt-4 rounded-xl border border-gold-500/50 px-4 py-2 text-sm font-semibold text-gold-800 hover:bg-gold-400/10 dark:text-gold-300">
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            {pinned.length > 0 && (
              <section aria-label="Pinned discussions" className="mb-6">
                <h2 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-gold-700 dark:text-gold-400">
                  <Pin className="h-3.5 w-3.5" /> Pinned
                </h2>
                <div className="space-y-3">{pinned.map(renderRow)}</div>
              </section>
            )}
            <section aria-label="Discussions">
              {pinned.length > 0 && (
                <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-gray-500 dark:text-gray-400">
                  {SORTS.find((s) => s.key === sort)?.label} · {total} {total === 1 ? 'thread' : 'threads'}
                </h2>
              )}
              <div className="space-y-3">{regular.map(renderRow)}</div>
            </section>
            {page < totalPages && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() => fetchPage(page + 1, true)}
                  disabled={loadingMore}
                  className="rounded-xl border border-gold-500/50 px-6 py-2.5 text-sm font-semibold text-gold-800 transition-colors hover:bg-gold-400/10 disabled:opacity-60 dark:text-gold-300"
                >
                  {loadingMore ? 'Loading…' : 'Load more'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Discussion;
