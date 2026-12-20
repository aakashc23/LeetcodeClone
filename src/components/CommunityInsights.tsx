import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Lightbulb, ChevronDown, ChevronUp, ThumbsUp, Sparkles, AlertTriangle, RefreshCw, Send, Gauge } from 'lucide-react';
import { API_URL } from '../config/api';
import { useAuth } from '../contexts/AuthContext';

interface Source {
  discussionId: string;
  commentId: string | null;
  author: string;
  excerpt: string;
  votes: number;
  link: string;
}
interface Approach {
  name: string;
  summary: string;
  complexity: string | null;
  votes: number;
  sources: Source[];
}
interface Tip {
  text: string;
  author: string;
  votes: number;
  link: string;
}
interface Insights {
  approaches: Approach[];
  tips: Tip[];
  totalComments: number;
  discussionCount: number;
  source: 'analysis' | 'ai';
  aiSummary?: string;
}

const card = 'rounded-xl border border-gray-200 dark:border-yellow-500/20 bg-white dark:bg-[#121212] p-4';
const gold = 'text-yellow-700 dark:text-yellow-400';

const CommunityInsights: React.FC<{ problemId: string }> = ({ problemId }) => {
  const { token } = useAuth();
  const [data, setData] = useState<Insights | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [content, setContent] = useState('');
  const [posting, setPosting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await axios.get(`${API_URL}/problems/${problemId}/insights`);
      setData(res.data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [problemId]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async () => {
    if (!token) return toast.error('Please log in to share your approach');
    if (!content.trim()) return toast.error('Write something first');
    setPosting(true);
    try {
      await axios.post(
        `${API_URL}/problems/${problemId}/insights`,
        { content: content.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Thanks for sharing your approach!');
      setContent('');
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Could not share your approach');
    } finally {
      setPosting(false);
    }
  };

  const form = (
    <div className={card}>
      <h3 className={`font-semibold mb-2 ${gold}`}>Share your approach</h3>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        maxLength={5000}
        rows={4}
        placeholder={token ? 'e.g. Use a hash map to store complements: O(n) time, O(n) space...' : 'Log in to share your approach'}
        disabled={!token || posting}
        className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-gray-100 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
      />
      <div className="flex items-center justify-between mt-2">
        <span className="text-xs text-gray-500">{content.length}/5000</span>
        <button
          onClick={submit}
          disabled={!token || posting || !content.trim()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-yellow-400 hover:bg-yellow-500 text-black text-sm font-semibold disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          {posting ? 'Sharing...' : 'Share'}
        </button>
      </div>
    </div>
  );

  if (loading && !data) {
    return (
      <div className="space-y-3 animate-pulse" data-testid="insights-loading">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 rounded-xl bg-gray-200 dark:bg-[#1c1c1c]" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className={`${card} text-center`}>
        <AlertTriangle className="h-6 w-6 mx-auto mb-2 text-yellow-600" />
        <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">Could not load community insights.</p>
        <button onClick={load} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-yellow-400 text-black text-sm font-semibold">
          <RefreshCw className="h-4 w-4" /> Retry
        </button>
      </div>
    );
  }

  const d = data!;
  return (
    <div className="space-y-4 text-gray-800 dark:text-gray-200">
      <div className="flex items-center gap-2">
        <Lightbulb className={`h-5 w-5 ${gold}`} />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Community Insights</h2>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        {d.approaches.length} approaches from {d.totalComments} comments in {d.discussionCount} discussions
      </p>

      {d.aiSummary && (
        <div className="rounded-xl border border-yellow-500/40 bg-yellow-50 dark:bg-yellow-400/10 p-4">
          <div className={`flex items-center gap-2 text-sm font-semibold mb-1 ${gold}`}>
            <Sparkles className="h-4 w-4" /> AI summary
          </div>
          <p className="text-sm">{d.aiSummary}</p>
        </div>
      )}

      {d.approaches.length === 0 && (
        <div className={`${card} text-center text-sm text-gray-600 dark:text-gray-400`}>
          No approaches shared yet. Be the first to share one below!
        </div>
      )}

      {d.approaches.map((a) => {
        const isOpen = !!open[a.name];
        return (
          <div key={a.name} className={card}>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h3 className={`font-semibold ${gold}`}>{a.name}</h3>
              {a.complexity && (
                <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-yellow-400 text-black font-medium">
                  <Gauge className="h-3 w-3" /> {a.complexity}
                </span>
              )}
              <span className="ml-auto inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                <ThumbsUp className="h-3 w-3" /> {a.votes}
              </span>
            </div>
            <p className="text-sm text-gray-700 dark:text-gray-300">{a.summary}</p>
            <button
              onClick={() => setOpen((o) => ({ ...o, [a.name]: !isOpen }))}
              className={`mt-2 inline-flex items-center gap-1 text-xs font-medium ${gold}`}
            >
              {isOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              {a.sources.length} source{a.sources.length === 1 ? '' : 's'}
            </button>
            {isOpen && (
              <ul className="mt-2 space-y-2">
                {a.sources.map((s, i) => (
                  <li key={i} className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#0A0A0A] p-3 text-sm">
                    <p className="text-gray-700 dark:text-gray-300">{s.excerpt}</p>
                    <div className="flex items-center justify-between mt-1 text-xs text-gray-500">
                      <span>
                        @{s.author} · {s.votes} votes
                      </span>
                      <Link to={s.link} className={`font-semibold hover:underline ${gold}`}>
                        View comment →
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}

      {d.tips.length > 0 && (
        <div className={card}>
          <h3 className={`font-semibold mb-2 flex items-center gap-2 ${gold}`}>
            <AlertTriangle className="h-4 w-4" /> Tips &amp; Pitfalls
          </h3>
          <ul className="space-y-2">
            {d.tips.map((t, i) => (
              <li key={i} className="text-sm flex items-start justify-between gap-3">
                <span>
                  {t.text} <span className="text-xs text-gray-500">— @{t.author}</span>
                </span>
                <Link to={t.link} className={`shrink-0 text-xs font-semibold hover:underline ${gold}`}>
                  View comment →
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {form}
    </div>
  );
};

export default CommunityInsights;
