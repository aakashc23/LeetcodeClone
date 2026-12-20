import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, CalendarDays, Target } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { API_URL } from '../config/api';
import { showError, showSuccess } from '../utils/toast';
import { Skeleton } from '../components/ux/Skeleton';
import { Card, PageShell, ProblemCard, ProblemRow, ProgressBar, ProgressRing, authHeader, errMsg, ghostBtn, goldBtn } from '../components/lists/shared';
import { PLAN_COLORS, PLAN_ICONS, PlanSummary } from '../components/lists/planMeta';

interface PlanDetail extends PlanSummary {
  sections: { title: string; problems: ProblemCard[] }[];
  progress: { solvedCount: number; total: number; percent: number };
  enrolled: boolean;
  enrollment?: { startedAt: string; dayNumber: number | null; totalDays: number; today: ProblemCard[] };
}

const StudyPlanDetail: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { user, token } = useAuth();
  const [plan, setPlan] = useState<PlanDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await axios.get(`${API_URL}/study-plans/${slug}`, token ? authHeader(token) : undefined);
      setPlan(r.data); setMissing(false);
    } catch { setMissing(true); } finally { setLoading(false); }
  }, [slug, token]);
  useEffect(() => { setLoading(true); load(); }, [load]);

  const toggleEnroll = async () => {
    if (!plan) return; setBusy(true);
    try {
      if (plan.enrolled) await axios.delete(`${API_URL}/study-plans/${slug}/enroll`, authHeader(token));
      else { await axios.post(`${API_URL}/study-plans/${slug}/enroll`, {}, authHeader(token)); showSuccess('You are enrolled. Good luck!'); }
      await load();
    } catch (e) { showError(errMsg(e)); } finally { setBusy(false); }
  };

  if (loading) return (
    <PageShell><div role="status" aria-label="Loading plan"><Skeleton className="h-44 w-full" rounded="rounded-2xl" /><Skeleton className="mt-6 h-72 w-full" rounded="rounded-2xl" /></div></PageShell>
  );
  if (missing || !plan) return (
    <PageShell><Card className="mx-auto max-w-lg p-8 text-center">
      <h1 className="text-xl font-bold text-gray-900 dark:text-white">Study plan not found</h1>
      <Link to="/study-plans" className={`${goldBtn} mt-5`}>See all plans</Link>
    </Card></PageShell>
  );

  const Icon = PLAN_ICONS[plan.icon] || PLAN_ICONS.layers; const col = PLAN_COLORS[plan.color] || PLAN_COLORS.gold;
  const e = plan.enrollment;
  return (
    <PageShell>
      <Link to="/study-plans" className="mb-4 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gold-600 dark:hover:text-gold-300"><ArrowLeft className="h-4 w-4" /> All plans</Link>
      <Card className="relative mb-6 overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gold-400/10 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-wrap items-center gap-6">
          <span className={`flex h-14 w-14 items-center justify-center rounded-2xl ${col.chip}`}><Icon className="h-7 w-7" /></span>
          <div className="min-w-0 flex-1 basis-64">
            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              <span className="rounded-full border border-gray-300 dark:border-white/15 px-2 py-0.5 font-medium">{plan.level}</span>
              <span>{plan.problemCount} problems</span>
              <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />about {plan.estimatedDays} day{plan.estimatedDays === 1 ? '' : 's'}</span>
            </div>
            <h1 className="mt-1 text-3xl font-extrabold text-gray-900 dark:text-white">{plan.title}</h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-600 dark:text-gray-400">{plan.description}</p>
          </div>
          <div className="flex flex-col items-center gap-3">
            <ProgressRing percent={plan.progress.percent} size={88} stroke={8} />
            <span className="text-xs text-gray-500 dark:text-gray-400">{plan.progress.solvedCount} of {plan.progress.total} solved</span>
          </div>
        </div>
        <div className="relative mt-5 flex flex-wrap items-center gap-3">
          {user ? (
            <button type="button" onClick={toggleEnroll} disabled={busy} className={plan.enrolled ? ghostBtn : goldBtn}>{plan.enrolled ? 'Leave plan' : 'Enroll in this plan'}</button>
          ) : <Link to="/login" className={goldBtn}>Sign in to enroll and track progress</Link>}
          <div className="min-w-[10rem] flex-1 max-w-sm"><ProgressBar value={plan.progress.solvedCount} total={plan.progress.total} label="Plan progress" /></div>
        </div>
      </Card>

      {e && (
        <Card className="mb-6 border-gold-500/40 p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-gold-700 dark:text-gold-300"><Target className="h-4 w-4" />
            {e.dayNumber ? `Day ${e.dayNumber} of ${e.totalDays}: today's problems` : 'Suggested next problems'}</h2>
          {e.today.length === 0 ? <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Nothing left to do. Nice work!</p> : (
            <div className="mt-2 divide-y divide-gray-200/70 dark:divide-white/5">{e.today.map((p) => <ProblemRow key={p._id} p={p} />)}</div>
          )}
        </Card>
      )}

      <div className="space-y-5">
        {plan.sections.map((s) => {
          const d = s.problems.filter((p) => p.solved).length;
          return (
            <Card key={s.title} className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-gray-200/70 dark:border-white/5 px-4 py-3">
                <h2 className="font-bold text-gray-900 dark:text-white">{s.title}</h2>
                <span className="text-xs text-gray-500 dark:text-gray-400">{d}/{s.problems.length}</span>
              </div>
              <div className="divide-y divide-gray-200/70 dark:divide-white/5">{s.problems.map((p) => <ProblemRow key={p._id} p={p} />)}</div>
            </Card>
          );
        })}
      </div>
    </PageShell>
  );
};

export default StudyPlanDetail;
