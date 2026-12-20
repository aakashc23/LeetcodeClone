import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { CheckCircle2, MessageSquare, Trophy, Swords, Users, Loader2, Sparkles, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { API_URL } from '../config/api';
import { showError } from '../utils/toast';
import { Avatar, DIFFICULTY_STYLES, SURFACE, timeAgo, fullDate } from '../components/discuss/shared';
import { Skeleton } from '../components/ux/Skeleton';
import UserRow, { type PersonRow } from '../components/social/UserRow';
import { FOLLOW_CHANGED_EVENT } from '../components/social/FollowButton';

interface FeedItem {
  type: 'solve' | 'discussion' | 'contest' | 'battle';
  date: string;
  actor: { username: string; avatar: string };
  link: string;
  problem?: { _id: string; title: string; difficulty?: string } | null;
  discussion?: { _id: string; title: string; tags: string[] };
  contest?: { _id: string; name: string };
  rank?: number;
  ratingChange?: number;
  problemsSolved?: number;
  opponent?: string | null;
}

const META = {
  solve: { icon: CheckCircle2, tone: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' },
  discussion: { icon: MessageSquare, tone: 'bg-sky-500/15 text-sky-600 dark:text-sky-300' },
  contest: { icon: Trophy, tone: 'bg-orange-500/15 text-orange-600 dark:text-orange-300' },
  battle: { icon: Swords, tone: 'bg-violet-500/15 text-violet-600 dark:text-violet-300' },
} as const;

const Who: React.FC<{ name: string }> = ({ name }) => (
  <Link to={`/profile/${name}`} className="font-bold text-gray-900 hover:text-gold-700 focus:outline-none focus-visible:underline dark:text-white dark:hover:text-gold-300">
    {name}
  </Link>
);

const signed = (n: number) => `${n >= 0 ? '+' : ''}${n}`;

const FeedCard: React.FC<{ item: FeedItem }> = ({ item }) => {
  const m = META[item.type];
  const Icon = m.icon;
  const delta = item.ratingChange ?? 0;
  return (
    <li>
      <article className={`${SURFACE} card-gold flex gap-3 p-4 sm:p-5`}>
        <Avatar name={item.actor.username} src={item.actor.avatar} size="md" ring={false} />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            <Who name={item.actor.username} />{' '}
            {item.type === 'solve' && 'solved'}
            {item.type === 'discussion' && 'started a discussion'}
            {item.type === 'contest' && 'finished'}
            {item.type === 'battle' && (item.opponent ? <>won a battle against <Who name={item.opponent} /></> : 'won a battle')}
            <time dateTime={item.date} title={fullDate(item.date)} className="ml-2 text-xs text-gray-500">{timeAgo(item.date)}</time>
          </p>

          <Link
            to={item.link}
            className="group mt-2 flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50/70 p-3 transition-colors hover:border-gold-500/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:border-white/10 dark:bg-white/[0.03]"
          >
            <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${m.tone}`} aria-hidden="true"><Icon className="h-4 w-4" /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-gray-900 dark:text-white">
                {item.type === 'solve' && item.problem?.title}
                {item.type === 'discussion' && item.discussion?.title}
                {item.type === 'contest' && item.contest?.name}
                {item.type === 'battle' && (item.problem?.title || 'Head-to-head battle')}
              </span>
              <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                {item.type === 'solve' && item.problem?.difficulty && (
                  <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${DIFFICULTY_STYLES[item.problem.difficulty] || ''}`}>{item.problem.difficulty}</span>
                )}
                {item.type === 'discussion' && item.discussion?.tags.map((t) => (
                  <span key={t} className="rounded-full border border-gray-200 px-2 py-0.5 dark:border-white/10">{t}</span>
                ))}
                {item.type === 'contest' && (
                  <>
                    <span>Rank #{item.rank ?? '-'}</span>
                    <span className={delta >= 0 ? 'font-semibold text-emerald-600 dark:text-emerald-400' : 'font-semibold text-red-500'}>{signed(delta)} rating</span>
                    {item.problemsSolved != null && <span>{item.problemsSolved} solved</span>}
                  </>
                )}
                {item.type === 'battle' && delta !== 0 && (
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">{signed(delta)} rating</span>
                )}
              </span>
            </span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-gray-400 group-hover:text-gold-600" aria-hidden="true" />
          </Link>
        </div>
      </article>
    </li>
  );
};

const Feed: React.FC = () => {
  const { token } = useAuth();
  const headers = useMemo(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token]);
  const [items, setItems] = useState<FeedItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [followingCount, setFollowingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [people, setPeople] = useState<PersonRow[] | null>(null);

  const loadFeed = useCallback(async (from?: string | null) => {
    from ? setLoadingMore(true) : setLoading(true);
    try {
      const qs = from ? `?cursor=${encodeURIComponent(from)}` : '';
      const { data } = await axios.get(`${API_URL}/social/feed${qs}`, headers);
      setItems((p) => (from ? [...p, ...data.items] : data.items));
      setCursor(data.nextCursor);
      setFollowingCount(data.followingCount || 0);
    } catch {
      showError('Could not load your feed');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [headers]);

  const loadPeople = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API_URL}/social/suggestions`, headers);
      setPeople(data.users);
    } catch {
      setPeople([]);
    }
  }, [headers]);

  useEffect(() => { loadFeed(); loadPeople(); }, [loadFeed, loadPeople]);

  // Following someone from the sidebar should refresh the feed (without a full-page skeleton).
  useEffect(() => {
    const h = () => {
      axios.get(`${API_URL}/social/feed`, headers).then((r) => {
        setItems(r.data.items); setCursor(r.data.nextCursor); setFollowingCount(r.data.followingCount || 0);
      }).catch(() => {});
    };
    window.addEventListener(FOLLOW_CHANGED_EVENT, h);
    return () => window.removeEventListener(FOLLOW_CHANGED_EVENT, h);
  }, [headers]);

  const empty = !loading && items.length === 0;

  const suggestions = (
    <section aria-labelledby="wtf-title" className={`${SURFACE} p-5`}>
      <h2 id="wtf-title" className="mb-1 flex items-center gap-2 text-base font-extrabold text-gray-900 dark:text-white">
        <Sparkles className="h-4 w-4 text-gold-500" aria-hidden="true" /> Who to follow
      </h2>
      <p className="mb-2 text-xs text-gray-500 dark:text-gray-400">Top solvers you are not following yet.</p>
      {people === null ? (
        <div className="space-y-3 py-2" role="status" aria-label="Loading suggestions">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3"><Skeleton className="h-10 w-10" rounded="rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-3.5 w-1/2" /><Skeleton className="h-3 w-1/3" /></div></div>
          ))}
        </div>
      ) : people.length === 0 ? (
        <p className="py-4 text-sm text-gray-600 dark:text-gray-400">You are following everyone we would suggest. Nice!</p>
      ) : (
        <ul className="divide-y divide-gray-100 dark:divide-white/5">
          {people.map((p) => <li key={p.username}><UserRow person={p} showStats /></li>)}
        </ul>
      )}
    </section>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-gold-50/60 via-transparent to-transparent dark:from-gold-400/[0.06]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-6">
          <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            <Users className="h-7 w-7 text-gold-500" aria-hidden="true" /> Following
          </h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">What the people you follow solved, posted and won in the last 60 days.</p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <main aria-label="Activity feed" className={`min-w-0 lg:order-1 ${empty ? 'order-2' : 'order-1'}`}>
            {loading ? (
              <ul className="space-y-3" role="status" aria-label="Loading feed">
                {[0, 1, 2, 3].map((i) => (
                  <li key={i} className={`${SURFACE} flex gap-3 p-5`}>
                    <Skeleton className="h-10 w-10 shrink-0" rounded="rounded-full" />
                    <div className="flex-1 space-y-3"><Skeleton className="h-3.5 w-2/3" /><Skeleton className="h-14 w-full" /></div>
                  </li>
                ))}
              </ul>
            ) : items.length === 0 ? (
              <div className={`${SURFACE} px-6 py-14 text-center`}>
                <Users className="mx-auto mb-3 h-10 w-10 text-gold-500/60" aria-hidden="true" />
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {followingCount === 0 ? 'Your feed is empty' : 'Nothing new yet'}
                </h2>
                <p className="mx-auto mt-1 max-w-sm text-sm text-gray-600 dark:text-gray-400">
                  {followingCount === 0
                    ? 'Follow a few strong solvers to see their solves, discussions and contest results here.'
                    : 'The people you follow have not been active in the last 60 days. Follow a few more!'}
                </p>
                <Link to="/problems" className="btn-gold mt-5 inline-flex rounded-xl px-5 py-2 text-sm">Solve a problem meanwhile</Link>
              </div>
            ) : (
              <>
                <ul className="space-y-3">{items.map((it, i) => <FeedCard key={`${it.type}-${it.date}-${i}`} item={it} />)}</ul>
                {cursor && (
                  <div className="mt-5 flex justify-center">
                    <button type="button" onClick={() => loadFeed(cursor)} disabled={loadingMore} className="inline-flex items-center gap-2 rounded-xl border border-gold-500/40 px-5 py-2 text-sm font-bold text-gold-700 hover:bg-gold-400/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 disabled:opacity-60 dark:text-gold-300">
                      {loadingMore && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Load more
                    </button>
                  </div>
                )}
              </>
            )}
          </main>
          <aside className={`lg:order-2 ${empty ? 'order-1' : 'order-2'}`}>
            <div className="lg:sticky lg:top-24">{suggestions}</div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default Feed;
