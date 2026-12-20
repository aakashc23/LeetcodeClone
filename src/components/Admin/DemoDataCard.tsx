import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { Database, Loader2, Trash2, Download } from 'lucide-react';
import { API_URL } from '../../config/api';
import { useTheme } from '../../contexts/ThemeContext';

interface Status {
  loaded: boolean;
  counts: { users: number; problems: number; discussions: number };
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

  const headers = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

  const refresh = useCallback(async () => {
    try {
      const res = await axios.get<Status>(BASE, { headers: headers() });
      setStatus(res.data);
    } catch {
      setStatus(null);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const errMsg = (e: any, fallback: string) => e?.response?.data?.message || fallback;

  const load = async () => {
    setBusy('load');
    try {
      const res = await axios.post<{ message: string; summary: Summary }>(BASE, {}, { headers: headers() });
      setSummary(res.data.summary);
      toast.success(res.data.message || 'Demo data loaded');
      await refresh();
    } catch (e) {
      toast.error(errMsg(e, 'Could not load demo data'));
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!window.confirm('Remove all demo data (demo users, demo problems, their discussions, contests and announcements)? Your own data is not touched.')) return;
    setBusy('remove');
    try {
      const res = await axios.delete<{ message: string }>(BASE, { headers: headers() });
      setSummary(null);
      toast.success(res.data.message || 'Demo data removed');
      await refresh();
    } catch (e) {
      toast.error(errMsg(e, 'Could not remove demo data'));
    } finally {
      setBusy(null);
    }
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
