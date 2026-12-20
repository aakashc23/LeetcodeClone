import React, { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { Database, Loader2, Trash2, Download } from 'lucide-react';
import { API_URL } from '../../config/api';
import { useTheme } from '../../contexts/ThemeContext';

interface Job {
  op: 'load' | 'remove';
  state: 'running' | 'done' | 'failed';
  startedAt: string;
  finishedAt: string | null;
  step: string;
  error: string;
  result: (Summary & { removed?: unknown }) | null;
}
interface Status {
  loaded: boolean;
  counts: { users: number; problems: number; discussions: number };
  job: Job | null;
}
interface Summary {
  users: { username: string; email: string; role: string }[];
  problems: { id: string; title: string; difficulty: string }[];
  counts: Record<string, number>;
}

const DEMO_PASSWORD = 'Demo@123';
const BASE = `${API_URL}/admin/demo-data`;

const DemoDataCard: React.FC = () => {
  const { isDark } = useTheme();
  const [status, setStatus] = useState<Status | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [busy, setBusy] = useState<'load' | 'remove' | null>(null);
  const [step, setStep] = useState('');
  const [elapsed, setElapsed] = useState(0);
  // the job we are waiting for (by start time), so a finished job is announced exactly once
  const watching = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const headers = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });
  const errMsg = (e: any, fallback: string) => e?.response?.data?.message || fallback;

  // Loading runs as a background job on the server (it can take a few minutes on a hosted
  // database), so we start it and then poll its status here.
  const poll = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    let job: Job | null = null;
    try {
      const res = await axios.get<Status>(BASE, { headers: headers() });
      setStatus(res.data);
      job = res.data.job;
    } catch {
      // keep waiting through a brief network hiccup or a server restart
      if (watching.current) timer.current = setTimeout(poll, 4000);
      return;
    }
    if (job && job.state === 'running') {
      watching.current = job.startedAt;
      setBusy(job.op);
      setStep(job.step);
      setElapsed(Math.round((Date.now() - new Date(job.startedAt).getTime()) / 1000));
      timer.current = setTimeout(poll, 2500);
      return;
    }
    if (job && watching.current === job.startedAt) {
      if (job.state === 'done') {
        if (job.op === 'load' && job.result?.users) setSummary(job.result as Summary);
        if (job.op === 'remove') setSummary(null);
        toast.success(job.op === 'load' ? 'Demo data loaded' : 'Demo data removed');
      } else {
        toast.error(`${job.op === 'load' ? 'Loading' : 'Removing'} demo data failed: ${job.error || 'see server logs'}`);
      }
    }
    watching.current = null;
    setBusy(null);
    setStep('');
  }, []);

  useEffect(() => {
    poll();
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [poll]);

  const start = async (op: 'load' | 'remove') => {
    setBusy(op);
    setStep('Starting...');
    setElapsed(0);
    try {
      const res = op === 'load'
        ? await axios.post<{ job: Job }>(BASE, {}, { headers: headers() })
        : await axios.delete<{ job: Job }>(BASE, { headers: headers() });
      watching.current = res.data.job?.startedAt || null;
    } catch (e: any) {
      // 409: a job is already running (another tab or admin) - follow that one instead
      if (e?.response?.status === 409 && e.response.data?.job) watching.current = e.response.data.job.startedAt;
      else {
        toast.error(errMsg(e, op === 'load' ? 'Could not load demo data' : 'Could not remove demo data'));
        setBusy(null);
        setStep('');
        return;
      }
    }
    poll();
  };

  const load = () => start('load');
  const remove = () => {
    if (!window.confirm('Remove all demo data (demo users, demo problems, their discussions, contests and announcements)? Your own data is not touched.')) return;
    start('remove');
  };

  const card = isDark ? 'bg-ink-900 border-ink-700 text-ink-100' : 'bg-white border-gray-200 text-gray-900';
  const muted = isDark ? 'text-ink-300' : 'text-gray-600';
  const accent = isDark ? 'text-yellow-400' : 'text-yellow-700';
  const chip = isDark ? 'bg-ink-800 border-ink-700' : 'bg-gray-50 border-gray-200';
  const goldBtn = 'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-black bg-yellow-400 hover:bg-yellow-500 disabled:opacity-60 disabled:cursor-not-allowed transition-colors';
  const dangerBtn = `inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border disabled:opacity-60 disabled:cursor-not-allowed transition-colors ${isDark ? 'border-red-500/50 text-red-400 hover:bg-red-500/10' : 'border-red-300 text-red-600 hover:bg-red-50'}`;

  return (
    <div data-testid="demo-data-card" className={`rounded-xl border p-5 ${card}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Database className={`h-5 w-5 ${accent}`} />
            Demo data
            {status && (
              <span className={`ml-2 text-xs font-semibold px-2 py-0.5 rounded-full border ${status.loaded
                ? (isDark ? 'border-yellow-500/50 text-yellow-400 bg-yellow-400/10' : 'border-yellow-600/40 text-yellow-700 bg-yellow-50')
                : (isDark ? 'border-ink-600 text-ink-300' : 'border-gray-300 text-gray-500')}`}>
                {status.loaded ? 'Loaded' : 'Not loaded'}
              </span>
            )}
          </h3>
          <p className={`text-sm mt-1 ${muted}`}>
            {status
              ? `${status.counts.users} demo users, ${status.counts.problems} problems, ${status.counts.discussions} discussions`
              : 'Sample users, problems, discussions, contests and announcements for testing.'}
          </p>
        </div>
        <div className="flex gap-2">
          <button className={goldBtn} onClick={load} disabled={busy !== null}>
            {busy === 'load' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {busy === 'load' ? 'Loading...' : 'Load demo data'}
          </button>
          <button className={dangerBtn} onClick={remove} disabled={busy !== null || (status !== null && !status.loaded)}>
            {busy === 'remove' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            {busy === 'remove' ? 'Removing...' : 'Remove demo data'}
          </button>
        </div>
      </div>

      {busy && (
        <div role="status" aria-live="polite" className={`mt-4 rounded-lg border px-3 py-2 text-sm flex items-center gap-2 ${chip}`}>
          <Loader2 className={`h-4 w-4 animate-spin shrink-0 ${accent}`} />
          <span className="min-w-0 truncate">{step || (busy === 'load' ? 'Loading demo data...' : 'Removing demo data...')}</span>
          <span className={`ml-auto shrink-0 tabular-nums ${muted}`}>{elapsed}s</span>
        </div>
      )}
      {busy === 'load' && (
        <p className={`mt-2 text-xs ${muted}`}>This can take a few minutes on a hosted database. You can leave this page; it keeps running on the server.</p>
      )}

      {summary && (
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div>
            <h4 className={`text-sm font-semibold mb-2 ${accent}`}>Demo logins (password: {DEMO_PASSWORD})</h4>
            <ul className="space-y-1.5">
              {summary.users.map((u) => (
                <li key={u.email} className={`text-sm rounded-lg border px-3 py-1.5 ${chip}`}>
                  <span className="font-medium">{u.username}</span>
                  <span className={`ml-2 ${muted}`}>{u.email}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className={`text-sm font-semibold mb-2 ${accent}`}>Demo problems</h4>
            <ul className="space-y-1.5">
              {summary.problems.map((p) => (
                <li key={p.id} className={`text-sm rounded-lg border px-3 py-1.5 flex items-center justify-between ${chip}`}>
                  <Link to={`/problems/${p.id}`} className={`font-medium hover:underline ${accent}`}>{p.title}</Link>
                  <span className={`text-xs ${muted}`}>{p.difficulty}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <p className={`mt-4 text-xs ${muted}`}>
        Demo accounts use a public password ({DEMO_PASSWORD}). Remove the demo data after testing. The demo admin account is never created from here; demo content is owned by your admin account.
      </p>
    </div>
  );
};

export default DemoDataCard;
