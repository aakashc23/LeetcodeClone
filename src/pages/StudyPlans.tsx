import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { CalendarDays, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { API_URL } from '../config/api';
import { showError } from '../utils/toast';
import { Skeleton } from '../components/ux/Skeleton';
import { Card, PageShell, ProgressRing, authHeader, errMsg } from '../components/lists/shared';
import { PLAN_COLORS, PLAN_ICONS, PlanSummary } from '../components/lists/planMeta';

const StudyPlans: React.FC = () => {
  const { token } = useAuth();
  const [plans, setPlans] = useState<PlanSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API_URL}/study-plans`, token ? authHeader(token) : undefined)
      .then((r) => setPlans(r.data.plans))
      .catch((e) => showError(errMsg(e, 'Could not load study plans')))
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <PageShell>
      <header className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Study <span className="text-gold-gradient">Plans</span></h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Guided paths through the problem set. Pick one, enroll to get a daily target, and watch your progress fill in as you solve.</p>
      </header>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading plans">
          {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-56 w-full" rounded="rounded-2xl" />)}
        </div>
      ) : plans.length === 0 ? (
        <Card className="p-8 text-center text-sm text-gray-600 dark:text-gray-400">No study plans are available yet. Check back once more problems are published.</Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((p) => {
            const Icon = PLAN_ICONS[p.icon] || PLAN_ICONS.layers; const col = PLAN_COLORS[p.color] || PLAN_COLORS.gold;
            const done = p.solvedCount ?? 0; const pct = p.problemCount ? Math.round((done / p.problemCount) * 100) : 0;
            const mix = p.difficultyMix;
            return (
              <Link key={p.slug} to={`/study-plans/${p.slug}`} className="card-gold group flex flex-col rounded-2xl bg-white dark:bg-ink-900/70 p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">
                <div className="flex items-start justify-between gap-3">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${col.chip}`}><Icon className="h-5 w-5" /></span>
                  {token && <ProgressRing percent={pct} size={52} stroke={5}>{pct === 100 ? <CheckCircle2 className="h-5 w-5 text-emerald-500" /> : <span className="text-[11px]">{pct}%</span>}</ProgressRing>}
                </div>
                <h2 className="mt-4 text-lg font-bold text-gray-900 dark:text-white group-hover:text-gold-600 dark:group-hover:text-gold-300">{p.title}</h2>
                <p className="mt-1 flex-1 text-sm text-gray-600 dark:text-gray-400">{p.tagline}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                  <span className="rounded-full border border-gray-300 dark:border-white/15 px-2 py-0.5 font-medium">{p.level}</span>
                  <span>{p.problemCount} problems</span>
                  <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{p.estimatedDays} day{p.estimatedDays === 1 ? '' : 's'}</span>
                </div>
                <div className="mt-3 flex items-center gap-3 text-[11px] font-semibold">
                  <span className="text-emerald-600 dark:text-emerald-300">{mix.Easy} Easy</span><span className="text-gold-700 dark:text-gold-300">{mix.Medium} Med</span><span className="text-red-600 dark:text-red-300">{mix.Hard} Hard</span>
                  {p.enrolled && <span className="ml-auto rounded-full bg-gold-400/20 px-2 py-0.5 text-gold-800 dark:text-gold-300">Enrolled</span>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </PageShell>
  );
};

export default StudyPlans;
