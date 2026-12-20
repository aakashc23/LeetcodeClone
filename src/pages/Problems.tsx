import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import {
  Search, CheckCircle2, Circle, CircleDot, Shuffle, Star, Trophy, ArrowUp, ArrowDown, ChevronsUpDown,
  ChevronLeft, ChevronRight, X, Building2, ListChecks, GraduationCap, Bookmark,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { API_URL } from '../config/api';
import { showError } from '../utils/toast';
import { DIFFICULTY_STYLES, Skeleton, SURFACE } from '../components/discuss/shared';
import ProgressSummary from '../components/problems/ProgressSummary';
import ReviewDueBanner from '../components/lists/ReviewDueBanner';

interface Problem {
  _id: string;
  serialNumber?: number;
  title: string;
  difficulty: string;
  acceptanceRate: number;
  userRating?: number;
  tags: string[];
  submissions: number;
  companies: string[];
}

interface POTD {
  problem: Problem;
  date: string;
  solvedCount: number;
}

type SortKey = 'title' | 'difficulty' | 'acceptance';
type SortOrder = 'asc' | 'desc';

const PAGE_SIZE = 15;

const Problems: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [problems, setProblems] = useState<Problem[]>([]);
  const [solved, setSolved] = useState<Set<string>>(new Set());
  const [attempted, setAttempted] = useState<Set<string>>(new Set());
  const [solvedByDiff, setSolvedByDiff] = useState({ easy: 0, medium: 0, hard: 0 });
  const [totals, setTotals] = useState<{ total: number; easy: number; medium: number; hard: number } | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [topics, setTopics] = useState<string[]>([]);
  const [potd, setPotd] = useState<POTD | null>(null);
  const [hasSolvedPOTD, setHasSolvedPOTD] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [difficulty, setDifficulty] = useState(searchParams.get('difficulty') || '');
  const [tag, setTag] = useState(searchParams.get('tags') || '');
  const [sort, setSort] = useState<{ key: SortKey; order: SortOrder } | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [picking, setPicking] = useState(false);
  const reqId = useRef(0);

  // keep URL filters in sync when navigated to with ?difficulty= / ?tags=
  useEffect(() => {
    setDifficulty(searchParams.get('difficulty') || '');
    setTag(searchParams.get('tags') || '');
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(searchTerm.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  const fetchProblems = useCallback(async () => {
    const id = ++reqId.current;
    setSearching(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (difficulty) params.set('difficulty', difficulty);
      if (tag) params.set('tags', tag);
      if (sort) { params.set('sort', sort.key); params.set('order', sort.order); }
      let url = `${API_URL}/problems`;
      if (debouncedSearch) { params.set('q', debouncedSearch); url += '/search'; }
      const res = await axios.get(`${url}?${params}`);
      if (id !== reqId.current) return;
      setProblems(Array.isArray(res.data?.problems) ? res.data.problems.filter(Boolean) : []);
      setTotalPages(Math.max(1, res.data.totalPages || 1));
      setTotalCount(res.data.total || 0);
    } catch {
      if (id === reqId.current) { showError('Failed to load problems'); setProblems([]); }
    } finally {
      if (id === reqId.current) { setLoading(false); setSearching(false); }
    }
  }, [page, difficulty, tag, sort, debouncedSearch]);

  useEffect(() => { fetchProblems(); }, [fetchProblems]);

  const fetchStatus = useCallback(async () => {
    if (!user) { setStatusLoading(false); return; }
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/problems/my-status`, { headers: { Authorization: `Bearer ${token}` } });
      setSolved(new Set(res.data.solved || []));
      setAttempted(new Set(res.data.attempted || []));
      setSolvedByDiff(res.data.solvedByDifficulty || { easy: 0, medium: 0, hard: 0 });
    } catch { /* non-fatal */ } finally { setStatusLoading(false); }
  }, [user]);

  const fetchPOTDStatus = useCallback(async () => {
    if (!user) return;
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/potd/status`, { headers: { Authorization: `Bearer ${token}` } });
      setHasSolvedPOTD(res.data.hasSolvedToday);
    } catch { /* non-fatal */ }
  }, [user]);

  useEffect(() => { fetchStatus(); fetchPOTDStatus(); }, [fetchStatus, fetchPOTDStatus]);

  useEffect(() => {
    axios.get(`${API_URL}/problems/summary`).then((r) => setTotals(r.data)).catch(() => {});
    axios.get(`${API_URL}/potd/today`).then((r) => setPotd(r.data)).catch(() => {});
    axios.get(`${API_URL}/problems/topic-stats`)
      .then((r) => setTopics((Array.isArray(r.data) ? r.data : []).map((x: { topic: string }) => x.topic).filter(Boolean).sort()))
      .catch(() => {});
  }, []);

  // Refresh status after a problem is solved elsewhere in the app
  useEffect(() => {
    const onSolved = async () => { await fetchStatus(); await fetchPOTDStatus(); if (user) await refreshUser(); };
    window.addEventListener('problemSolved', onSolved);
    return () => window.removeEventListener('problemSolved', onSolved);
  }, [fetchStatus, fetchPOTDStatus, refreshUser, user]);

  const pickRandom = async () => {
    setPicking(true);
    try {
      const params = new URLSearchParams();
      if (difficulty) params.set('difficulty', difficulty);
      if (tag) params.set('tags', tag);
      const res = await axios.get(`${API_URL}/problems/random?${params}`);
      navigate(`/problems/${res.data._id}`);
    } catch {
      showError('No problems match the current filters');
    } finally {
      setPicking(false);
    }
  };

  const toggleSort = (key: SortKey) => {
    setPage(1);
    setSort((s) => {
      if (!s || s.key !== key) return { key, order: 'asc' };
      if (s.order === 'asc') return { key, order: 'desc' };
      return null;
    });
  };

  const clearFilters = () => {
    setDifficulty(''); setTag(''); setSearchTerm(''); setDebouncedSearch(''); setSort(null); setPage(1);
    setSearchParams({});
  };

  const hasFilters = !!(difficulty || tag || searchTerm || sort);
  const tagOptions = tag && !topics.includes(tag) ? [tag, ...topics] : topics;

  const statusIcon = (id: string) =>
    solved.has(id) ? (
      <CheckCircle2 className="h-5 w-5 text-emerald-500" aria-label="Solved" />
    ) : attempted.has(id) ? (
      <CircleDot className="h-5 w-5 text-gold-500" aria-label="Attempted" />
    ) : (
      <Circle className="h-5 w-5 text-gray-300 dark:text-white/15" aria-hidden="true" />
    );

  const renderTh = (k: SortKey, label: string, className = '') => {
    const active = sort?.key === k;
    return (
      <th key={k} scope="col" aria-sort={active ? (sort!.order === 'asc' ? 'ascending' : 'descending') : 'none'} className={`px-4 py-3 text-left ${className}`}>
        <button
          type="button"
          onClick={() => toggleSort(k)}
          className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
            active ? 'text-gold-700 dark:text-gold-300' : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
          }`}
        >
          {label}
          {active ? (sort!.order === 'asc' ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />) : <ChevronsUpDown className="h-3.5 w-3.5 opacity-60" />}
        </button>
      </th>
    );
  };

  const tagChips = (p: Problem, max = 2) => (
    <div className="flex flex-wrap gap-1">
      {(p.tags || []).slice(0, max).map((t) => (
        <span key={t} className="rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-300">
          {t}
        </span>
      ))}
      {(p.tags?.length || 0) > max && (
        <span className="rounded-full px-1.5 py-0.5 text-[11px] font-medium text-gray-500 dark:text-gray-400">+{p.tags.length - max}</span>
      )}
    </div>
  );

  const pageWindow = (() => {
    const pages: (number | '…')[] = [];
    const add = (n: number | '…') => pages.push(n);
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) add(i);
      else if (pages[pages.length - 1] !== '…') add('…');
    }
    return pages;
  })();

  const field =
    'w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/30 dark:border-white/15 dark:bg-ink-900 dark:text-gray-100';

  return (
    <div className="min-h-screen bg-gradient-to-b from-gold-50/60 via-transparent to-transparent dark:from-gold-400/[0.06]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-gold-700 dark:text-gold-400">
              <ListChecks className="h-3.5 w-3.5" /> Practice
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-4xl">Problems</h1>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Sharpen your skills one problem at a time.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/study-plans"
              className="inline-flex items-center gap-2 rounded-xl border border-gold-500/40 bg-white/70 px-4 py-2.5 text-sm font-semibold text-gold-800 transition-colors hover:border-gold-500 hover:bg-gold-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 dark:bg-ink-800/70 dark:text-gold-300 dark:hover:bg-gold-400/10"
            >
              <GraduationCap className="h-4 w-4" aria-hidden="true" /> Study plans
            </Link>
            {user && (
              <Link
                to="/lists"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white/70 px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:border-gold-500 hover:text-gold-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 dark:border-white/10 dark:bg-ink-800/70 dark:text-gray-200 dark:hover:text-gold-300"
              >
                <Bookmark className="h-4 w-4" aria-hidden="true" /> My lists
              </Link>
            )}
            <button
              type="button"
              onClick={pickRandom}
              disabled={picking}
              className="btn-gold inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm disabled:opacity-60"
            >
              <Shuffle className="h-4 w-4" /> {picking ? 'Picking…' : 'Pick One'}
            </button>
          </div>
        </header>

        <ReviewDueBanner className="mb-6" />

        {/* Summary row */}
        <div className="mb-6 grid gap-4 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <ProgressSummary
              loggedIn={!!user}
              loading={statusLoading || !totals}
              totals={totals}
              solved={solvedByDiff}
              attempted={attempted.size}
            />
          </div>

          <section
            aria-label="Problem of the day"
            className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-gold-500/40 bg-gradient-to-br from-gold-50 via-white to-gold-100/60 p-5 shadow-sm dark:from-gold-400/[0.12] dark:via-ink-800 dark:to-ink-900 sm:p-6 lg:col-span-2"
          >
            <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-gold-400/20 blur-3xl" />
            {potd?.problem ? (
              <>
                <div className="relative">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-gold-700 dark:text-gold-300">
                      <Star className="h-3.5 w-3.5" /> Problem of the Day
                    </span>
                    <span className="rounded-full bg-gold-400 px-2 py-0.5 text-[11px] font-extrabold text-ink-950">+10 coins</span>
                  </div>
                  <h2 className="line-clamp-2 text-lg font-extrabold leading-snug text-gray-900 dark:text-white">{potd.problem.title}</h2>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${DIFFICULTY_STYLES[potd.problem.difficulty] || ''}`}>
                      {potd.problem.difficulty}
                    </span>
                    {(potd.problem.tags || []).slice(0, 3).map((t) => (
                      <span key={t} className="rounded-full border border-gold-500/30 px-2 py-0.5 text-[11px] font-medium text-gold-800 dark:text-gold-300">{t}</span>
                    ))}
                  </div>
                </div>
                <div className="relative mt-5 flex items-center justify-between gap-3">
                  <span className="text-xs text-gray-600 dark:text-gray-400">{potd.solvedCount || 0} solved today</span>
                  {hasSolvedPOTD ? (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-4 py-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" /> Completed
                    </span>
                  ) : (
                    <Link to={`/problems/${potd.problem._id}`} className="btn-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm">
                      <Trophy className="h-4 w-4" /> Solve Now
                    </Link>
                  )}
                </div>
              </>
            ) : (
              <div className="relative flex h-full flex-col items-center justify-center py-6 text-center">
                <Star className="mb-2 h-8 w-8 text-gold-500/60" />
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">Problem of the Day</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Check back soon for today&apos;s challenge.</p>
              </div>
            )}
          </section>
        </div>

        {/* Filters */}
        <div className={`${SURFACE} mb-4 p-3 sm:p-4`}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_180px_220px_auto]">
            <div className="relative sm:col-span-2 lg:col-span-1">
              <label htmlFor="p-search" className="sr-only">Search problems</label>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="p-search"
                type="search"
                placeholder="Search by title, number or topic…"
                className={`${field} pl-10 pr-9`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searching && (
                <span className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-gold-500 border-t-transparent" aria-hidden="true" />
              )}
            </div>
            <div>
              <label htmlFor="p-diff" className="sr-only">Difficulty</label>
              <select id="p-diff" className={field} value={difficulty} onChange={(e) => { setDifficulty(e.target.value); setPage(1); }}>
                <option value="">All difficulties</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
            <div>
              <label htmlFor="p-tag" className="sr-only">Topic</label>
              <select id="p-tag" className={field} value={tag} onChange={(e) => { setTag(e.target.value); setPage(1); }}>
                <option value="">All topics</option>
                {tagOptions.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasFilters}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:text-gray-200 dark:hover:bg-white/5 sm:col-span-2 lg:col-span-1"
            >
              <X className="h-4 w-4" /> Clear
            </button>
          </div>
        </div>

        {/* Table (md+) */}
        <div className={`${SURFACE} hidden overflow-hidden md:block`}>
          <table className="w-full table-fixed text-sm">
            <caption className="sr-only">Problems list</caption>
            <colgroup>
              <col className="w-14" />
              <col />
              <col className="w-32" />
              <col className="w-36" />
              <col className="w-64" />
              <col className="hidden w-48 xl:table-column" />
            </colgroup>
            <thead className="border-b border-gray-200 bg-gray-50/80 dark:border-white/10 dark:bg-white/[0.03]">
              <tr>
                <th scope="col" className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  <span className="sr-only">Status</span>
                </th>
                {renderTh('title', 'Title')}
                {renderTh('difficulty', 'Difficulty')}
                {renderTh('acceptance', 'Acceptance')}
                <th scope="col" className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Topics</th>
                <th scope="col" className="hidden px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 xl:table-cell">Companies</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-white/[0.06]">
              {loading
                ? Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i}>
                      <td className="px-4 py-4"><Skeleton className="h-5 w-5 rounded-full" /></td>
                      <td className="px-4 py-4"><Skeleton className="h-4 w-3/4" /></td>
                      <td className="px-4 py-4"><Skeleton className="h-5 w-16 rounded-full" /></td>
                      <td className="px-4 py-4"><Skeleton className="h-4 w-14" /></td>
                      <td className="px-4 py-4"><Skeleton className="h-5 w-40" /></td>
                      <td className="hidden px-4 py-4 xl:table-cell"><Skeleton className="h-5 w-28" /></td>
                    </tr>
                  ))
                : problems.map((p) => (
                    <tr
                      key={p._id}
                      onClick={() => navigate(`/problems/${p._id}`)}
                      className="group cursor-pointer transition-colors hover:bg-gold-400/[0.07]"
                    >
                      <td className="px-4 py-3.5">{statusIcon(p._id)}</td>
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/problems/${p._id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="block truncate font-semibold text-gray-900 hover:text-gold-700 focus-visible:outline-none focus-visible:underline dark:text-gray-100 dark:hover:text-gold-300"
                        >
                          {p.serialNumber ? <span className="mr-2 font-normal tabular-nums text-gray-400">{p.serialNumber}.</span> : null}
                          {p.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${DIFFICULTY_STYLES[p.difficulty] || ''}`}>{p.difficulty}</span>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-gray-700 dark:text-gray-300">
                        {(p.acceptanceRate || 0).toFixed(1)}%
                      </td>
                      <td className="px-4 py-3.5">{tagChips(p, 2)}</td>
                      <td className="hidden px-4 py-3.5 xl:table-cell">
                        <div className="flex flex-wrap items-center gap-1">
                          {(p.companies || []).slice(0, 1).map((c) => (
                            <span key={c} className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                              <Building2 className="h-3 w-3" />{c}
                            </span>
                          ))}
                          {(p.companies?.length || 0) > 1 && <span className="text-[11px] text-gray-500">+{p.companies.length - 1}</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>

        {/* Cards (mobile) */}
        <div className="space-y-2.5 md:hidden">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className={`${SURFACE} space-y-2.5 p-4`}>
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-5 w-1/2" />
                </div>
              ))
            : problems.map((p) => (
                <Link
                  key={p._id}
                  to={`/problems/${p._id}`}
                  className={`${SURFACE} block p-4 transition-colors hover:border-gold-500/50`}
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 shrink-0">{statusIcon(p._id)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold leading-snug text-gray-900 dark:text-gray-100">
                        {p.serialNumber ? <span className="mr-1.5 font-normal text-gray-400">{p.serialNumber}.</span> : null}{p.title}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${DIFFICULTY_STYLES[p.difficulty] || ''}`}>{p.difficulty}</span>
                        <span className="text-xs tabular-nums text-gray-500 dark:text-gray-400">{(p.acceptanceRate || 0).toFixed(1)}% acceptance</span>
                      </div>
                      <div className="mt-2">{tagChips(p, 3)}</div>
                    </div>
                  </div>
                </Link>
              ))}
        </div>

        {!loading && problems.length === 0 && (
          <div className={`${SURFACE} px-6 py-16 text-center`}>
            <Search className="mx-auto mb-3 h-10 w-10 text-gold-500/60" />
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">No problems found</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Try adjusting your search or filters.</p>
            {hasFilters && (
              <button type="button" onClick={clearFilters} className="mt-4 rounded-xl border border-gold-500/50 px-4 py-2 text-sm font-semibold text-gold-800 hover:bg-gold-400/10 dark:text-gold-300">
                Clear filters
              </button>
            )}
          </div>
        )}

        {/* Pagination */}
        {!loading && problems.length > 0 && (
          <nav aria-label="Pagination" className="mt-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Showing <span className="font-semibold text-gray-900 dark:text-white">{(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalCount || page * PAGE_SIZE)}</span>
              {totalCount ? <> of <span className="font-semibold text-gray-900 dark:text-white">{totalCount}</span></> : null}
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                aria-label="Previous page"
                className="rounded-lg border border-gray-300 p-2 text-gray-700 hover:bg-gray-50 disabled:opacity-40 dark:border-white/15 dark:text-gray-200 dark:hover:bg-white/5"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {pageWindow.map((n, i) =>
                n === '…' ? (
                  <span key={`e${i}`} className="px-1.5 text-gray-400">…</span>
                ) : (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPage(n)}
                    aria-current={page === n ? 'page' : undefined}
                    className={`min-w-[2.25rem] rounded-lg border px-2.5 py-1.5 text-sm font-semibold tabular-nums transition-colors ${
                      page === n
                        ? 'border-gold-500 bg-gold-400 text-ink-950'
                        : 'border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-white/15 dark:text-gray-200 dark:hover:bg-white/5'
                    }`}
                  >
                    {n}
                  </button>
                )
              )}
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                aria-label="Next page"
                className="rounded-lg border border-gray-300 p-2 text-gray-700 hover:bg-gray-50 disabled:opacity-40 dark:border-white/15 dark:text-gray-200 dark:hover:bg-white/5"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </nav>
        )}
      </div>
    </div>
  );
};

export default Problems;
