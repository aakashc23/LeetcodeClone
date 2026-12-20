import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles, Swords, MessagesSquare, Zap, Video, Trophy, ArrowRight, Quote, Rocket, Lightbulb, Code2, Users, Mic, ArrowUp,
} from 'lucide-react';
import { plainExcerpt } from '../discuss/plain';
import { timeAgo } from '../discuss/shared';
import { API_URL } from '../../config/api';
import { Skeleton } from './Skeleton';

/** Fades/slides children in once they scroll into view (CSS handles reduced motion). */
export const Reveal: React.FC<{ children: React.ReactNode; delay?: number; className?: string }> = ({ children, delay = 0, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return; }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }),
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`ct-reveal ${seen ? 'is-visible' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
};

const SectionHeading: React.FC<{ eyebrow: string; title: React.ReactNode; sub?: string }> = ({ eyebrow, title, sub }) => (
  <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
    <span className="inline-block text-xs font-semibold uppercase tracking-[0.18em] text-yellow-700 dark:text-yellow-400 mb-3">{eyebrow}</span>
    <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-gray-900 dark:text-white">{title}</h2>
    {sub && <p className="mt-4 text-base sm:text-lg text-gray-600 dark:text-gray-400">{sub}</p>}
  </div>
);

const compact = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M` : n >= 10_000 ? `${Math.round(n / 1000)}K` : n.toLocaleString();

/* ---------------------------------------------------------------- */
/* Social-proof stats strip                                          */
/* ---------------------------------------------------------------- */
interface Platform { totalUsers: number; totalProblems: number; totalSubmissions: number; activeGames: number }

export const StatsStrip: React.FC = () => {
  const [data, setData] = useState<Platform | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'fallback'>('loading');

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`${API_URL}/stats/platform`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('stats'))))
      .then((d: Platform) => {
        if (d && typeof d.totalProblems === 'number' && (d.totalProblems > 0 || d.totalUsers > 0)) { setData(d); setState('ok'); }
        else setState('fallback');
      })
      .catch((e) => { if (e?.name !== 'AbortError') setState('fallback'); });
    return () => ctrl.abort();
  }, []);

  const live: { label: string; value: string }[] = data
    ? [
        { label: 'Developers', value: compact(data.totalUsers) },
        { label: 'Problems', value: compact(data.totalProblems) },
        { label: 'Submissions', value: compact(data.totalSubmissions) },
        { label: 'Battles live now', value: String(data.activeGames) },
      ]
    : [];
  const fallback = [
    { label: 'Smart AI hints', value: 'AI' },
    { label: 'Live 1v1 battles', value: '1v1' },
    { label: 'Weekly contests', value: '7d' },
    { label: 'Mock interviews', value: '24/7' },
  ];
  const tiles = state === 'ok' ? live : fallback;

  return (
    <section aria-label="Platform statistics" className="relative z-10 -mt-6 sm:-mt-10 mb-16 sm:mb-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="rounded-2xl border border-gray-200 dark:border-yellow-400/20 bg-white/80 dark:bg-ink-900/70 backdrop-blur-md shadow-xl dark:shadow-[0_20px_60px_-30px_rgba(245,197,24,0.35)]">
          <dl className="grid grid-cols-2 md:grid-cols-4 divide-gray-200 dark:divide-white/10 md:divide-x">
            {tiles.map((t, i) => (
              <div key={t.label} className={`px-4 py-5 sm:py-6 text-center ${i < 2 ? 'border-b md:border-b-0 border-gray-200 dark:border-white/10' : ''} ${i % 2 === 0 ? 'border-r md:border-r-0 border-gray-200 dark:border-white/10' : ''}`}>
                {state === 'loading' ? (
                  <div className="space-y-2" role="status" aria-label="Loading">
                    <Skeleton className="h-8 w-20 mx-auto" />
                    <Skeleton className="h-3 w-24 mx-auto" />
                  </div>
                ) : (
                  <>
                    <dd className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gold-gradient tabular-nums">{t.value}{state === 'ok' && i < 3 && t.value !== '0' ? '+' : ''}</dd>
                    <dt className="mt-1 text-xs sm:text-sm text-gray-600 dark:text-gray-400">{t.label}</dt>
                  </>
                )}
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
};

/* ---------------------------------------------------------------- */
/* How it works + feature bento                                      */
/* ---------------------------------------------------------------- */
const steps = [
  { icon: <Code2 className="h-5 w-5" />, title: 'Solve', text: 'Pick a problem, write code in the browser and get instant verdicts.' },
  { icon: <Lightbulb className="h-5 w-5" />, title: 'Get unstuck', text: 'Ask for a nudge, not the answer. AI hints and community insights guide you.' },
  { icon: <Trophy className="h-5 w-5" />, title: 'Compete', text: 'Take on friends in 1v1 battles and climb the weekly contest ladder.' },
];

const Card: React.FC<{ to: string; span?: string; icon: React.ReactNode; title: string; text: string; children?: React.ReactNode }> = ({ to, span = '', icon, title, text, children }) => (
  <Link
    to={to}
    className={`group relative flex flex-col overflow-hidden rounded-3xl border border-gray-200 dark:border-white/10 bg-white dark:bg-ink-900/60 p-6 sm:p-7 transition-all duration-300 hover:-translate-y-1 hover:border-yellow-500/50 dark:hover:border-yellow-400/40 hover:shadow-xl dark:hover:shadow-[0_24px_60px_-28px_rgba(245,197,24,0.35)] ${span}`}
  >
    <div className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-yellow-400/10 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" aria-hidden="true" />
    <div className="relative flex items-center justify-between">
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-yellow-300 to-yellow-600 text-black shadow-gold-sm">{icon}</span>
      <ArrowRight className="h-5 w-5 text-gray-400 group-hover:text-yellow-500 group-hover:translate-x-1 transition-all" aria-hidden="true" />
    </div>
    <h3 className="relative mt-5 text-xl font-bold text-gray-900 dark:text-white">{title}</h3>
    <p className="relative mt-2 text-sm sm:text-[15px] leading-relaxed text-gray-600 dark:text-gray-400">{text}</p>
    {children && <div className="relative mt-5 flex-1 flex items-end">{children}</div>}
  </Link>
);

const mono = 'font-mono text-xs';

export const FeatureBento: React.FC = () => (
  <section aria-labelledby="features-heading" className="mb-20 sm:mb-28">
    <Reveal>
      <SectionHeading
        eyebrow="How it works"
        title={<span id="features-heading">Learn faster. <span className="text-gold-gradient">Win more.</span></span>}
        sub="Everything between &lsquo;I&rsquo;m stuck&rsquo; and &lsquo;I got the offer&rsquo; in one place."
      />
    </Reveal>

    <div className="grid gap-4 sm:grid-cols-3 mb-8 sm:mb-10">
      {steps.map((s, i) => (
        <Reveal key={s.title} delay={i * 80}>
          <div className="flex items-start gap-4 rounded-2xl border border-dashed border-gray-300 dark:border-white/15 p-5 h-full">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-yellow-500/50 text-yellow-700 dark:text-yellow-400 bg-yellow-400/10">{s.icon}</span>
            <div>
              <p className="text-xs font-semibold text-yellow-700 dark:text-yellow-500">Step {i + 1}</p>
              <h3 className="font-bold text-gray-900 dark:text-white">{s.title}</h3>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{s.text}</p>
            </div>
          </div>
        </Reveal>
      ))}
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
      <Reveal className="md:col-span-2">
        <Card to="/problems" span="h-full" icon={<Sparkles className="h-5 w-5" />} title="Smart AI Hints" text="Stuck on a problem? Get a progressive hint that points the way without spoiling the solution, tuned to your code.">
          <div className="w-full rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/40 p-4 space-y-2.5">
            <div className={`${mono} text-gray-500`}>Hint 1 of 3</div>
            <p className="text-sm text-gray-800 dark:text-gray-200">Think about what you&rsquo;d need to look up in O(1) while scanning the array once&hellip;</p>
            <div className="flex gap-2 pt-1">
              <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-400/15 text-yellow-800 dark:text-yellow-300 border border-yellow-500/30">Hash map</span>
              <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-200/70 dark:bg-white/10 text-gray-600 dark:text-gray-400">Next hint</span>
            </div>
          </div>
        </Card>
      </Reveal>
      <Reveal delay={80}>
        <Card to="/game" span="h-full" icon={<Swords className="h-5 w-5" />} title="1v1 Battles" text="Race another coder on the same problem, live. Ratings, anti-cheat and bragging rights included.">
          <div className="w-full flex items-center justify-between rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/40 px-4 py-3 text-sm">
            <span className="font-semibold text-gray-800 dark:text-gray-200">You</span>
            <span className="text-xs font-bold text-yellow-700 dark:text-yellow-400">VS</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">Rival</span>
          </div>
        </Card>
      </Reveal>
      <Reveal>
        <Card to="/rapidfire" span="h-full" icon={<Zap className="h-5 w-5" />} title="Rapid Fire" text="Beat the clock with quick-fire questions to sharpen fundamentals.">
          <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-white/10 overflow-hidden"><div className="h-full w-2/3 rounded-full bg-gradient-to-r from-yellow-300 to-yellow-600" /></div>
        </Card>
      </Reveal>
      <Reveal className="md:col-span-2" delay={80}>
        <Card to="/top" span="h-full" icon={<MessagesSquare className="h-5 w-5" />} title="Community Insights" text="Read how others approached it, share your own take and learn the patterns behind the problem.">
          <div className="w-full space-y-2">
            {[['asha_k', 'Sliding window made this click for me.'], ['dev_rohan', 'Watch out for the empty-input edge case.']].map(([u, t]) => (
              <div key={u} className="flex items-start gap-2.5 rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/40 px-3 py-2.5">
                <span className="mt-0.5 h-6 w-6 shrink-0 rounded-full bg-gradient-to-br from-yellow-300 to-yellow-600" aria-hidden="true" />
                <p className="text-sm text-gray-700 dark:text-gray-300"><span className="font-semibold text-gray-900 dark:text-white">{u}</span> &middot; {t}</p>
              </div>
            ))}
          </div>
        </Card>
      </Reveal>
      <Reveal>
        <Card to="/meet" span="h-full" icon={<Video className="h-5 w-5" />} title="Live Meet" text="Pair-program or mock-interview with a friend in a shared room.">
          <div className="flex -space-x-2" aria-hidden="true">
            {[0, 1, 2].map((i) => <span key={i} className="h-8 w-8 rounded-full border-2 border-white dark:border-ink-900 bg-gradient-to-br from-yellow-200 to-yellow-600" style={{ opacity: 1 - i * 0.2 }} />)}
          </div>
        </Card>
      </Reveal>
      <Reveal className="md:col-span-2" delay={80}>
        <Card to="/contest" span="h-full" icon={<Trophy className="h-5 w-5" />} title="Contests" text="Weekly rated contests with live leaderboards. Test yourself against the whole community.">
          <div className="w-full space-y-1.5">
            {[['1', 'Top solver', '4/4'], ['2', 'Runner-up', '4/4'], ['3', 'Rising star', '3/4']].map(([r, n, sc]) => (
              <div key={r} className="flex items-center gap-3 rounded-lg bg-gray-50 dark:bg-black/40 border border-gray-200 dark:border-white/10 px-3 py-2 text-sm">
                <span className="w-5 text-center font-bold text-yellow-700 dark:text-yellow-400">{r}</span>
                <span className="flex-1 text-gray-800 dark:text-gray-200">{n}</span>
                <span className={`${mono} text-gray-500`}>{sc}</span>
              </div>
            ))}
          </div>
        </Card>
      </Reveal>
    </div>
  </section>
);

/* ---------------------------------------------------------------- */
/* From the community: real, live posts from Discuss                 */
/* ---------------------------------------------------------------- */
interface PulsePost {
  _id: string; title: string; excerpt?: string; content?: string; isPinned?: boolean;
  score?: number; commentCount?: number; createdAt: string; tags?: string[];
  author?: { username?: string } | null;
}

export const CommunityPulse: React.FC = () => {
  const [posts, setPosts] = useState<PulsePost[] | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`${API_URL}/discussion?sort=hot&limit=10`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        if (!alive) return;
        const list: PulsePost[] = (d.discussions || []).filter((x: PulsePost) => !x.isPinned && x.author?.username).slice(0, 3);
        setPosts(list);
      })
      .catch(() => alive && setPosts([]));
    return () => { alive = false; };
  }, []);

  // Nothing to show (empty or unreachable database): leave the section out rather than show filler.
  if (posts && posts.length === 0) return null;

  return (
    <section aria-labelledby="pulse-heading" className="mb-20 sm:mb-28">
      <Reveal>
        <SectionHeading eyebrow="From the community" title={<span id="pulse-heading">What coders are talking about</span>} sub="Live from Discuss: approaches, interview experiences and questions from people practising here." />
      </Reveal>
      <div className="grid gap-4 sm:gap-5 md:grid-cols-3">
        {(posts || [null, null, null]).map((p, i) => (
          <Reveal key={p?._id || i} delay={i * 90}>
            {p ? (
              <Link
                to={`/top/${p._id}`}
                className="group relative flex h-full flex-col rounded-3xl border border-gray-200 bg-white p-6 transition-colors hover:border-yellow-500/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 dark:border-white/10 dark:bg-ink-900/60 sm:p-7"
              >
                <Quote className="h-6 w-6 text-yellow-500/70" aria-hidden="true" />
                <h3 className="mt-4 line-clamp-2 text-base font-bold text-gray-900 group-hover:text-yellow-700 dark:text-white dark:group-hover:text-yellow-300">{p.title}</h3>
                <p className="mt-2 line-clamp-3 flex-1 text-[15px] leading-relaxed text-gray-600 dark:text-gray-300">{plainExcerpt(p.excerpt || p.content || '', 180)}</p>
                <div className="mt-6 flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-yellow-300 to-yellow-600 text-sm font-bold text-black" aria-hidden="true">
                    {(p.author?.username || '?').charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{p.author?.username}</span>
                    <span className="block text-xs text-gray-500">{timeAgo(p.createdAt)}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3 text-xs font-semibold text-gray-500 dark:text-gray-400">
                    <span className="inline-flex items-center gap-1" aria-label={`${p.score || 0} votes`}><ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />{p.score || 0}</span>
                    <span className="inline-flex items-center gap-1" aria-label={`${p.commentCount || 0} comments`}><MessagesSquare className="h-3.5 w-3.5" aria-hidden="true" />{p.commentCount || 0}</span>
                  </span>
                </div>
              </Link>
            ) : (
              <div className="h-56 rounded-3xl border border-gray-200 p-6 dark:border-white/10"><Skeleton className="h-full w-full rounded-2xl" /></div>
            )}
          </Reveal>
        ))}
      </div>
      <div className="mt-6 text-center">
        <Link to="/top" className="inline-flex items-center gap-1.5 text-sm font-semibold text-yellow-700 hover:underline dark:text-yellow-300">
          Browse all discussions <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
};

/* ---------------------------------------------------------------- */
/* Final call to action                                              */
/* ---------------------------------------------------------------- */
export const FinalCTA: React.FC<{ loggedIn: boolean }> = ({ loggedIn }) => (
  <Reveal>
    <section aria-labelledby="cta-heading" className="relative overflow-hidden rounded-[2rem] border border-yellow-500/30 bg-gradient-to-br from-yellow-300 via-yellow-400 to-yellow-600 px-6 py-12 sm:px-12 sm:py-16 text-center text-black mb-4">
      <div className="pointer-events-none absolute -top-20 -left-20 h-64 w-64 rounded-full bg-white/30 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-black/10 blur-3xl" aria-hidden="true" />
      <div className="relative">
        <h2 id="cta-heading" className="text-3xl sm:text-5xl font-extrabold tracking-tight">{loggedIn ? 'Keep the streak alive.' : 'Ready to claim your throne?'}</h2>
        <p className="mt-4 max-w-xl mx-auto text-base sm:text-lg text-black/75">
          {loggedIn ? 'Jump back in with a fresh problem, a battle or this week\u2019s contest.' : 'Create a free account in seconds and solve your first problem today.'}
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to={loggedIn ? '/problems' : '/register'} className="inline-flex items-center justify-center gap-2 rounded-xl bg-black px-7 py-3.5 font-bold text-yellow-300 hover:bg-ink-800 transition-colors w-full sm:w-auto">
            <Rocket className="h-5 w-5" aria-hidden="true" /> {loggedIn ? 'Solve a problem' : 'Get started free'}
          </Link>
          <Link to={loggedIn ? '/game' : '/problems'} className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-black/70 px-7 py-3.5 font-bold text-black hover:bg-black/10 transition-colors w-full sm:w-auto">
            {loggedIn ? <><Users className="h-5 w-5" aria-hidden="true" /> Start a battle</> : <><Mic className="h-5 w-5" aria-hidden="true" /> Explore first</>}
          </Link>
        </div>
      </div>
    </section>
  </Reveal>
);
