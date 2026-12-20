import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Brain, CalendarCheck, EyeOff, Eye, Flame, GraduationCap, Layers, PartyPopper, RotateCcw, ExternalLink } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { API_URL } from '../config/api';
import { showError, showSuccess } from '../utils/toast';
import { Skeleton } from '../components/ux/Skeleton';
import AddToListMenu from '../components/lists/AddToListMenu';
import { Card, DifficultyPill, PageShell, authHeader, errMsg, ghostBtn, goldBtn } from '../components/lists/shared';

type Rating = 'again' | 'hard' | 'good' | 'easy';
interface Item {
  _id: string; stage: number; dueAt: string; reviewCount: number; suspended: boolean;
  problem: { _id: string; title: string; difficulty: string; serialNumber?: number; tags?: string[] };
  nextIntervals: Record<Rating, number>;
}
interface ReviewData {
  due: Item[]; upcoming: Item[]; suspended: Item[];
  stats: { due: number; scheduled: number; mastered: number; reviewedToday: number; suspended: number };
  forecast: { date: string; count: number }[];
}

const RATINGS: { key: Rating; label: string; cls: string }[] = [
  { key: 'again', label: 'Again', cls: 'border-red-500/40 text-red-700 dark:text-red-300 hover:bg-red-500/10' },
  { key: 'hard', label: 'Hard', cls: 'border-orange-500/40 text-orange-700 dark:text-orange-300 hover:bg-orange-500/10' },
  { key: 'good', label: 'Good', cls: 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10' },
  { key: 'easy', label: 'Easy', cls: 'border-sky-500/40 text-sky-700 dark:text-sky-300 hover:bg-sky-500/10' },
];

const fmtDays = (d: number) => (d >= 60 ? `${Math.round(d / 30)}mo` : d >= 14 && d % 7 === 0 ? `${d / 7}w` : `${d}d`);
const STAGE_LABEL = ['New', 'Learning', 'Learning', 'Familiar', 'Familiar', 'Strong', 'Mastered'];

const Review: React.FC = () => {
  const { token } = useAuth();
  const [data, setData] = useState<ReviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [showSusp, setShowSusp] = useState(false);

  const load = useCallback(async () => {
    try { const r = await axios.get(`${API_URL}/review`, authHeader(token)); setData(r.data); }
    catch (e) { showError(errMsg(e, 'Could not load your review queue')); }
    finally { setLoading(false); }
  }, [token]);
  useEffect(() => { load(); }, [load]);

  const rate = async (it: Item, rating: Rating) => {
    setBusy(it._id);
    try {
      await axios.post(`${API_URL}/review/${it.problem._id}`, { rating }, authHeader(token));
      showSuccess(`Scheduled again in ${fmtDays(it.nextIntervals[rating])}`);
      await load();
    } catch (e) { showError(errMsg(e)); } finally { setBusy(null); }
  };
  const suspend = async (it: Item) => {
    setBusy(it._id);
    try { await axios.post(`${API_URL}/review/${it.problem._id}/suspend`, {}, authHeader(token)); await load(); }
    catch (e) { showError(errMsg(e)); } finally { setBusy(null); }
  };

  const s = data?.stats;
  const max = Math.max(1, ...(data?.forecast.map((f) => f.count) || [1]));
  return (
    <PageShell>
      <header className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Review <span className="text-gold-gradient">Queue</span></h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Problems you solved resurface on a spaced schedule so the patterns actually stick.</p>
      </header>

      {loading ? (
        <div role="status" aria-label="Loading review queue" className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-20" rounded="rounded-2xl" />)}</div>
          <Skeleton className="h-24 w-full" rounded="rounded-2xl" /><Skeleton className="h-40 w-full" rounded="rounded-2xl" />
        </div>
      ) : data && s ? (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Due now', v: s.due, icon: Flame, hi: s.due > 0 }, { label: 'Reviewed today', v: s.reviewedToday, icon: CalendarCheck },
              { label: 'In your queue', v: s.scheduled, icon: Layers }, { label: 'Mastered', v: s.mastered, icon: GraduationCap },
            ].map(({ label, v, icon: Icon, hi }) => (
              <Card key={label} className={`p-4 ${hi ? 'border-gold-500/50' : ''}`}>
                <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400"><Icon className={`h-4 w-4 ${hi ? 'text-gold-500' : ''}`} />{label}</div>
                <div className="mt-1 text-2xl font-extrabold tabular-nums text-gray-900 dark:text-white">{v}</div>
              </Card>
            ))}
          </div>

          <Card className="mb-6 p-4 sm:p-5">
            <h2 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">Next 14 days</h2>
            <div className="flex h-24 items-end gap-1.5 sm:gap-2" role="img" aria-label={`Forecast of reviews due over the next 14 days: ${data.forecast.map((f) => f.count).join(', ')}`}>
              {data.forecast.map((f, i) => {
                const d = new Date(f.date);
                return (
                  <div key={f.date} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}: ${f.count}`}>
                    <span className="text-[10px] tabular-nums text-gray-500 dark:text-gray-400">{f.count || ''}</span>
                    <div className={`w-full rounded-t ${i === 0 ? 'bg-gold-400' : 'bg-gold-400/40'}`} style={{ height: `${Math.max(f.count ? 8 : 2, (f.count / max) * 56)}px`, opacity: f.count ? 1 : 0.4 }} />
                    <span className="text-[10px] text-gray-400">{i === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'narrow' })}</span>
                  </div>
                );
              })}
            </div>
          </Card>

          <section aria-labelledby="due-h">
            <h2 id="due-h" className="mb-3 text-lg font-bold text-gray-900 dark:text-white">Due for review {s.due > 0 && <span className="text-gray-400">({s.due})</span>}</h2>
            {data.due.length === 0 ? (
              <Card className="p-8 text-center">
                {s.scheduled === 0 ? (
                  <>
                    <Brain className="mx-auto h-10 w-10 text-gold-500" aria-hidden="true" />
                    <h3 className="mt-3 text-lg font-bold text-gray-900 dark:text-white">Nothing to review yet</h3>
                    <p className="mx-auto mt-1 max-w-md text-sm text-gray-600 dark:text-gray-400">Solve a problem and it joins your queue automatically. Then you will see it again after 1, 3, 7, 16 days and so on.</p>
                    <Link to="/problems" className={`${goldBtn} mt-5`}>Solve a problem</Link>
                  </>
                ) : (
                  <>
                    <PartyPopper className="mx-auto h-10 w-10 text-gold-500" aria-hidden="true" />
                    <h3 className="mt-3 text-lg font-bold text-gray-900 dark:text-white">You are all caught up</h3>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{data.upcoming.length ? `${data.upcoming.length} more coming up in the next two weeks.` : 'Nothing is due soon.'}</p>
                  </>
                )}
              </Card>
            ) : (
              <div className="space-y-3">
                {data.due.map((it) => (
                  <Card key={it._id} className="p-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="min-w-0 flex-1 basis-56">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate font-semibold text-gray-900 dark:text-white">{it.problem.serialNumber ? `${it.problem.serialNumber}. ` : ''}{it.problem.title}</h3>
                          <DifficultyPill difficulty={it.problem.difficulty} />
                        </div>
                        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{STAGE_LABEL[it.stage]} · reviewed {it.reviewCount}x{it.problem.tags?.length ? ` · ${it.problem.tags.slice(0, 3).join(', ')}` : ''}</p>
                      </div>
                      <Link to={`/problems/${it.problem._id}`} className={goldBtn}><ExternalLink className="h-4 w-4" /> Solve again</Link>
                      <AddToListMenu problemId={it.problem._id} compact />
                      <button type="button" onClick={() => suspend(it)} disabled={busy === it._id} aria-label={`Suspend ${it.problem.title}`} title="Stop scheduling this problem" className={ghostBtn}><EyeOff className="h-4 w-4" /></button>
                    </div>
                    <div className="mt-3 border-t border-gray-200/70 dark:border-white/5 pt-3">
                      <p className="mb-2 text-xs text-gray-500 dark:text-gray-400">How did it go? The next review is scheduled by your answer.</p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label={`Rate ${it.problem.title}`}>
                        {RATINGS.map((r) => (
                          <button key={r.key} type="button" disabled={busy === it._id} onClick={() => rate(it, r.key)} data-rating={r.key}
                            className={`flex flex-col items-center rounded-lg border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 disabled:opacity-50 ${r.cls}`}>
                            {r.label}<span className="text-[11px] font-normal opacity-80">{fmtDays(it.nextIntervals[r.key])}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          {data.upcoming.length > 0 && (
            <section className="mt-8" aria-labelledby="up-h">
              <h2 id="up-h" className="mb-3 text-lg font-bold text-gray-900 dark:text-white">Coming up</h2>
              <Card className="divide-y divide-gray-200/70 dark:divide-white/5">
                {data.upcoming.slice(0, 12).map((it) => (
                  <div key={it._id} className="flex items-center gap-3 px-4 py-3 text-sm">
                    <Link to={`/problems/${it.problem._id}`} className="min-w-0 flex-1 truncate text-gray-900 dark:text-gray-100 hover:text-gold-600 dark:hover:text-gold-300">{it.problem.title}</Link>
                    <DifficultyPill difficulty={it.problem.difficulty} />
                    <span className="w-20 text-right text-xs text-gray-500 dark:text-gray-400">{new Date(it.dueAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                  </div>
                ))}
              </Card>
            </section>
          )}

          {data.suspended.length > 0 && (
            <section className="mt-8">
              <button type="button" onClick={() => setShowSusp((v) => !v)} aria-expanded={showSusp} className="text-sm font-semibold text-gray-600 dark:text-gray-300 hover:text-gold-600">{showSusp ? 'Hide' : 'Show'} suspended ({data.suspended.length})</button>
              {showSusp && (
                <Card className="mt-3 divide-y divide-gray-200/70 dark:divide-white/5">
                  {data.suspended.map((it) => (
                    <div key={it._id} className="flex items-center gap-3 px-4 py-3 text-sm">
                      <span className="min-w-0 flex-1 truncate text-gray-700 dark:text-gray-300">{it.problem.title}</span>
                      <button type="button" onClick={() => suspend(it)} disabled={busy === it._id} className={ghostBtn}><Eye className="h-4 w-4" /> Resume</button>
                    </div>
                  ))}
                </Card>
              )}
            </section>
          )}

          <Card className="mt-10 p-5">
            <h2 className="flex items-center gap-2 font-bold text-gray-900 dark:text-white"><RotateCcw className="h-4 w-4 text-gold-500" /> How it works</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600 dark:text-gray-400">
              <li>Every problem you solve is added to this queue and comes back after 1 day, then 3, 7, 16, 35, 90 and 180 days.</li>
              <li>Solve it again, then rate how it felt. <strong>Again</strong> restarts the schedule, <strong>Hard</strong> repeats the current step sooner, <strong>Good</strong> moves one step forward, <strong>Easy</strong> skips a step.</li>
              <li>Already solved lots of problems? To avoid a wall of reviews, older solves are spread out so at most 5 new problems become due per day.</li>
              <li>Suspend a problem to take it out of the schedule; resume it any time.</li>
            </ul>
          </Card>
        </>
      ) : null}
    </PageShell>
  );
};

export default Review;
