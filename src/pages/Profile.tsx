import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import {
  Github, Linkedin, Trophy, Zap, Award, Target, Activity, MapPin, GraduationCap, Pencil, Camera,
  CheckCircle2, Swords, Medal, Crown, Code2, X, Sparkles, UserX, Hash,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { API_URL } from '../config/api';
import { showError, showSuccess } from '../utils/toast';
import SubmissionCalendar from '../components/SubmissionCalendar';
import DifficultyDonut from '../components/profile/DifficultyDonut';
import RatingChart, { RatingPoint } from '../components/profile/RatingChart';
import ShareProfile from '../components/profile/ShareProfile';
import FollowButton from '../components/social/FollowButton';
import FollowStats from '../components/social/FollowStats';
import ReportButton from '../components/social/ReportButton';
import { Avatar, DIFFICULTY_STYLES, Skeleton, SURFACE, fullDate, ratingTier, timeAgo } from '../components/discuss/shared';

interface Profile {
  _id: string;
  username: string;
  email?: string;
  role: string;
  createdAt?: string;
  totalProblemsCount?: number;
  profile: {
    firstName: string; lastName: string; linkedIn: string; github: string; avatar: string; bio: string;
    location: string; college: string; branch: string; graduationYear: number | null;
  };
  stats: {
    problemsSolved: { total: number; easy: number; medium: number; hard: number };
    problemsAttempted: number; totalSubmissions: number; correctSubmissions: number; accuracy: number;
    currentStreak: number; maxStreak: number;
    gamesPlayed?: number; gamesWon?: number; rapidFireGamesPlayed?: number; rapidFireGamesWon?: number;
  };
  ratings: { gameRating: number; rapidFireRating: number; contestRating: number; globalRank: number; percentile: number };
  topicProgress: { topic: string; solved: number; total: number }[];
  badges: { name: string; description?: string; earnedAt?: string; iconUrl?: string }[];
  solvedProblems: { _id: string; title: string; difficulty: string; tags?: string[] }[];
  gameHistory: { opponent?: { username: string } | null; result: string; ratingChange: number; problem?: { title: string; difficulty: string } | null; date: string }[];
  contestHistory: { contest?: { name: string } | null; rank: number; score: number; ratingChange: number; date: string; problemsSolved?: number; totalProblems?: number }[];
  submissions: { problem: string; status: string; language: string; runtime: number; memory: number; date: string }[];
  recentActivities: { type: string; date: string; message: string }[];
  recentAccepted: { problem: { _id: string; title: string; difficulty: string; serialNumber?: number }; language?: string; runtime?: number; date: string }[];
  difficultyTotals: { total: number; easy: number; medium: number; hard: number };
  solvedByDifficulty: { easy: number; medium: number; hard: number } | null;
  ranking: { totalUsers: number; contestRank: number; gameRank: number; percentile: number } | null;
}

const AVATARS = [
  'https://png.pngtree.com/background/20230611/original/pngtree-cartoon-with-a-man-in-glasses-wearing-headphones-picture-image_3169569.jpg',
  'https://www.freepngimg.com/download/youtube/63841-profile-twitch-youtube-avatar-discord-free-download-image.png',
  'https://png.pngtree.com/png-clipart/20230531/original/pngtree-3d-avatar-a-nurse-female-png-image_9174297.png',
  'https://static.vecteezy.com/system/resources/previews/021/907/479/large_2x/anime-girl-avatar-ai-generated-photo.jpg',
  'https://wallpapers.com/images/hd/aesthetic-profile-picture-pjnvodm0tj798j1q.jpg',
  'https://toppng.com/uploads/preview/cool-avatar-transparent-image-cool-boy-avatar-11562893383qsirclznyw.png',
];

function normalize(d: any): Profile {
  const p = d.profile || {};
  const s = d.stats || {};
  const r = d.ratings || {};
  return {
    _id: d._id || '',
    username: d.username || '',
    email: d.email,
    role: d.role || 'user',
    createdAt: d.createdAt,
    totalProblemsCount: d.totalProblemsCount,
    profile: {
      firstName: p.firstName || '', lastName: p.lastName || '', linkedIn: p.linkedIn || '', github: p.github || '',
      avatar: p.avatar || '', bio: p.bio || '', location: p.location || '', college: p.college || '',
      branch: p.branch || '', graduationYear: p.graduationYear || null,
    },
    stats: {
      problemsSolved: {
        total: s.problemsSolved?.total || 0, easy: s.problemsSolved?.easy || 0,
        medium: s.problemsSolved?.medium || 0, hard: s.problemsSolved?.hard || 0,
      },
      problemsAttempted: s.problemsAttempted || 0, totalSubmissions: s.totalSubmissions || 0,
      correctSubmissions: s.correctSubmissions || 0, accuracy: s.accuracy || 0,
      currentStreak: s.currentStreak || 0, maxStreak: s.maxStreak || 0,
      gamesPlayed: s.gamesPlayed || 0, gamesWon: s.gamesWon || 0,
      rapidFireGamesPlayed: s.rapidFireGamesPlayed || 0, rapidFireGamesWon: s.rapidFireGamesWon || 0,
    },
    ratings: {
      gameRating: r.gameRating ?? 1200, rapidFireRating: r.rapidFireRating ?? 1200,
      contestRating: r.contestRating ?? 1200, globalRank: r.globalRank || 0, percentile: r.percentile || 0,
    },
    topicProgress: d.topicProgress || [],
    badges: d.badges || [],
    solvedProblems: d.solvedProblems || [],
    gameHistory: d.gameHistory || [],
    contestHistory: d.contestHistory || [],
    submissions: d.submissions || [],
    recentActivities: d.recentActivities || [],
    recentAccepted: d.recentAccepted || [],
    difficultyTotals: d.difficultyTotals || { total: d.totalProblemsCount || 0, easy: 0, medium: 0, hard: 0 },
    solvedByDifficulty: d.solvedByDifficulty || null,
    ranking: d.ranking || null,
  };
}

const Card: React.FC<{ title?: React.ReactNode; action?: React.ReactNode; className?: string; children: React.ReactNode }> = ({ title, action, className = '', children }) => (
  <section className={`${SURFACE} min-w-0 p-5 sm:p-6 ${className}`}>
    {(title || action) && (
      <div className="mb-4 flex items-center justify-between gap-3">
        {title && <h2 className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">{title}</h2>}
        {action}
      </div>
    )}
    {children}
  </section>
);

const Empty: React.FC<{ icon: React.ReactNode; title: string; hint?: string; cta?: { to: string; label: string } }> = ({ icon, title, hint, cta }) => (
  <div className="flex flex-col items-center px-4 py-8 text-center">
    <div className="mb-2 text-gold-500/60">{icon}</div>
    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{title}</p>
    {hint && <p className="mt-0.5 max-w-xs text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
    {cta && <Link to={cta.to} className="mt-3 rounded-lg border border-gold-500/50 px-3 py-1.5 text-xs font-bold text-gold-800 hover:bg-gold-400/10 dark:text-gold-300">{cta.label}</Link>}
  </div>
);

const ProfilePage: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [lbTab, setLbTab] = useState<'topContest' | 'topGame' | 'topRapidFire'>('topContest');
  const [leaderboard, setLeaderboard] = useState<{ topContest: any[]; topGame: any[]; topRapidFire: any[] }>({ topContest: [], topGame: [], topRapidFire: [] });
  const [editForm, setEditForm] = useState({ firstName: '', lastName: '', linkedIn: '', github: '', bio: '', location: '', college: '', branch: '', graduationYear: '' });

  const fetchProfile = useCallback(async () => {
    if (!username) return;
    setLoading(true);
    setError(null);
    try {
      const headers = localStorage.getItem('token') ? { Authorization: `Bearer ${localStorage.getItem('token')}` } : undefined;
      const res = await axios.get(`${API_URL}/profile/${encodeURIComponent(username)}`, { headers });
      const n = normalize(res.data);
      setProfile(n);
      setEditForm({
        firstName: n.profile.firstName, lastName: n.profile.lastName, linkedIn: n.profile.linkedIn, github: n.profile.github,
        bio: n.profile.bio, location: n.profile.location, college: n.profile.college, branch: n.profile.branch,
        graduationYear: n.profile.graduationYear ? String(n.profile.graduationYear) : '',
      });
    } catch (e: any) {
      setError(e.response?.status === 404 ? 'No user with that username exists.' : e.response?.data?.message || 'Failed to load profile');
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => { setIsEditing(false); fetchProfile(); }, [fetchProfile]);

  useEffect(() => {
    axios.get(`${API_URL}/stats/global-leaderboard`).then((r) => setLeaderboard(r.data)).catch(() => {});
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdating(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API_URL}/profile/update`, {
        profile: { ...editForm, graduationYear: editForm.graduationYear ? parseInt(editForm.graduationYear) : null, avatar: profile?.profile.avatar },
      }, { headers: { Authorization: `Bearer ${token}` } });
      showSuccess('Profile updated successfully');
      setIsEditing(false);
      fetchProfile();
      await refreshUser();
    } catch (err: any) {
      showError(err.response?.data?.message || 'Error updating profile');
    } finally {
      setIsUpdating(false);
    }
  };

  const pickAvatar = async (url: string) => {
    if (!profile) return;
    setImageUploading(true);
    try {
      const res = await fetch(`${API_URL}/profile/update`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ profile: { ...profile.profile, avatar: url } }),
      });
      if (res.ok) {
        setProfile((p) => p && { ...p, profile: { ...p.profile, avatar: url } });
        setShowAvatarModal(false);
        refreshUser?.();
      } else showError('Could not update avatar');
    } finally {
      setImageUploading(false);
    }
  };

  const isOwnProfile = !!user && !!profile && user.username === profile.username;

  // ---- derived data ----
  const ratingPoints: RatingPoint[] = useMemo(() => {
    if (!profile) return [];
    const seen = new Set<string>();
    const rows = profile.contestHistory
      .filter((c) => c && c.date)
      .filter((c) => { const k = `${c.contest?.name}-${c.date}`; if (seen.has(k)) return false; seen.add(k); return true; })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let r = profile.ratings.contestRating;
    const out: RatingPoint[] = [];
    for (let i = rows.length - 1; i >= 0; i--) {
      out.unshift({ date: rows[i].date, rating: r, change: rows[i].ratingChange || 0, contest: rows[i].contest?.name || 'Contest', rank: rows[i].rank });
      r -= rows[i].ratingChange || 0;
    }
    return out;
  }, [profile]);

  const skills = useMemo(() => {
    if (!profile) return [] as { topic: string; solved: number }[];
    if (profile.topicProgress.length > 0) {
      return [...profile.topicProgress].filter((t) => t.topic).sort((a, b) => b.solved - a.solved).map((t) => ({ topic: t.topic, solved: t.solved }));
    }
    const m = new Map<string, number>();
    profile.solvedProblems.forEach((p) => (p.tags || []).forEach((t) => m.set(t, (m.get(t) || 0) + 1)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([topic, solved]) => ({ topic, solved }));
  }, [profile]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading profile">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-4">
            <div className={`${SURFACE} space-y-4 p-6`}>
              <Skeleton className="mx-auto h-24 w-24 rounded-full" />
              <Skeleton className="mx-auto h-6 w-40" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
            <Skeleton className="h-40 w-full rounded-2xl" />
          </div>
          <div className="space-y-6 lg:col-span-8">
            <Skeleton className="h-52 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="h-52 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <UserX className="mb-4 h-14 w-14 text-gold-500/70" />
        <h2 className="mb-1 text-2xl font-bold text-gray-900 dark:text-white">Profile not found</h2>
        <p className="mb-5 text-sm text-gray-600 dark:text-gray-400">{error || "The user you're looking for doesn't exist."}</p>
        <div className="flex gap-2">
          <button onClick={fetchProfile} className="btn-gold rounded-xl px-5 py-2.5 text-sm">Try Again</button>
          <Link to="/problems" className="rounded-xl border border-gold-500/50 px-5 py-2.5 text-sm font-semibold text-gold-800 dark:text-gold-300">Browse problems</Link>
        </div>
      </div>
    );
  }

  const { ratings, stats, ranking } = profile;
  const tier = ratingTier(ratings.contestRating);
  const fullName = [profile.profile.firstName, profile.profile.lastName].filter(Boolean).join(' ');

  const fromDocs = profile.solvedByDifficulty && (profile.solvedByDifficulty.easy + profile.solvedByDifficulty.medium + profile.solvedByDifficulty.hard) > 0;
  const solved = fromDocs ? profile.solvedByDifficulty! : { easy: stats.problemsSolved.easy, medium: stats.problemsSolved.medium, hard: stats.problemsSolved.hard };
  const totals = profile.difficultyTotals;
  const solvedTotal = solved.easy + solved.medium + solved.hard;
  const accRate = stats.totalSubmissions > 0 ? Math.round((stats.correctSubmissions / stats.totalSubmissions) * 1000) / 10 : 0;

  const percentile = ratings.percentile || ranking?.percentile || 0;
  const topPct = percentile ? Math.max(0.1, Math.round((100 - percentile) * 10) / 10) : null;
  const contestRank = ranking?.contestRank || ratings.globalRank || 0;
  const peak = ratingPoints.length ? Math.max(...ratingPoints.map((p) => p.rating)) : ratings.contestRating;
  const bestRank = (() => { const v = profile.contestHistory.map((c) => c.rank).filter((x) => x > 0); return v.length ? Math.min(...v) : 0; })();
  const gameWinRate = profile.gameHistory.length ? Math.round((profile.gameHistory.filter((g) => g.result === 'win').length / profile.gameHistory.length) * 100) : 0;
  const rfPlayed = stats.rapidFireGamesPlayed || 0;
  const rfWinRate = rfPlayed ? Math.round(((stats.rapidFireGamesWon || 0) / rfPlayed) * 100) : 0;
  const joined = profile.createdAt ? new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : '';
  const org = [profile.profile.college, profile.profile.branch].filter(Boolean).join(' · ') + (profile.profile.graduationYear ? ` '${String(profile.profile.graduationYear).slice(-2)}` : '');
  const recentContests = [...profile.contestHistory].filter((c) => c.contest).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);
  const lb = leaderboard[lbTab] || [];
  const lbKey = lbTab === 'topContest' ? 'contestRating' : lbTab === 'topGame' ? 'gameRating' : 'rapidFireRating';

  const input = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/30 dark:border-white/15 dark:bg-ink-900 dark:text-white';
  const lbl = 'mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-300';

  return (
    <div className="min-h-screen bg-gradient-to-b from-gold-50/60 via-transparent to-transparent dark:from-gold-400/[0.06]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* ================= LEFT ================= */}
          <aside className="min-w-0 space-y-6 lg:col-span-4 xl:col-span-3">
            <section className={`${SURFACE} relative overflow-hidden`}>
              {!isOwnProfile && (
                <div className="absolute right-3 top-3 z-10">
                  <ReportButton targetType="user" username={profile.username} compact />
                </div>
              )}
              <div className="h-20 bg-gradient-to-r from-gold-500/30 via-gold-300/20 to-transparent dark:from-gold-400/25" />
              <div className="-mt-12 px-5 pb-5 sm:px-6">
                <div className="relative mb-3 inline-block">
                  <Avatar name={profile.username} src={profile.profile.avatar} rating={ratings.contestRating} size="lg" />
                  {isOwnProfile && (
                    <button
                      type="button"
                      onClick={() => setShowAvatarModal(true)}
                      aria-label="Change avatar"
                      title="Change avatar"
                      className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-gold-400 text-ink-950 shadow-lg hover:bg-gold-300 dark:border-ink-800"
                    >
                      <Camera className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-gray-900 dark:text-white">{profile.username}</h1>
                {fullName && <p className="text-sm text-gray-600 dark:text-gray-300">{fullName}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${tier.chip}`}>
                    <Crown className="h-3 w-3" /> {tier.name} · {ratings.contestRating}
                  </span>
                  {profile.role === 'admin' && <span className="rounded-full bg-gold-400 px-2 py-0.5 text-[10px] font-extrabold uppercase text-ink-950">Admin</span>}
                </div>
                <div className="mt-2">
                  <FollowStats username={profile.username} />
                </div>

                {profile.profile.bio && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-gray-600 dark:text-gray-300">{profile.profile.bio}</p>}

                <dl className="mt-4 space-y-1.5 text-sm text-gray-600 dark:text-gray-300">
                  {profile.profile.location && <div className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0 text-gold-600 dark:text-gold-400" /><dd className="min-w-0 truncate">{profile.profile.location}</dd></div>}
                  {org.trim() && <div className="flex items-center gap-2"><GraduationCap className="h-4 w-4 shrink-0 text-gold-600 dark:text-gold-400" /><dd className="min-w-0 truncate">{org}</dd></div>}
                  {joined && <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 shrink-0 text-gold-600 dark:text-gold-400" /><dd>Joined {joined}</dd></div>}
                </dl>

                {(profile.profile.github || profile.profile.linkedIn) && (
                  <div className="mt-4 flex gap-2">
                    {profile.profile.github && (
                      <a href={profile.profile.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub profile" className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-700 transition-colors hover:border-gold-500/60 hover:text-gold-700 dark:border-white/10 dark:text-gray-200 dark:hover:text-gold-300"><Github className="h-4 w-4" /></a>
                    )}
                    {profile.profile.linkedIn && (
                      <a href={profile.profile.linkedIn} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn profile" className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-700 transition-colors hover:border-gold-500/60 hover:text-gold-700 dark:border-white/10 dark:text-gray-200 dark:hover:text-gold-300"><Linkedin className="h-4 w-4" /></a>
                    )}
                  </div>
                )}

                {/* rank row */}
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Rank</div>
                    <div className="text-lg font-extrabold tabular-nums text-gray-900 dark:text-white">{contestRank ? `#${contestRank}` : 'Unranked'}</div>
                    {ranking && <div className="text-[11px] text-gray-500 dark:text-gray-400">of {ranking.totalUsers}</div>}
                  </div>
                  <div className="rounded-xl border border-gold-500/30 bg-gold-400/[0.08] p-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-gold-700 dark:text-gold-300">Percentile</div>
                    <div className="whitespace-nowrap text-base font-extrabold tabular-nums text-gray-900 dark:text-white">{topPct != null ? `Top ${topPct}%` : 'N/A'}</div>
                  </div>
                </div>

                {isOwnProfile && (
                  <button
                    type="button"
                    onClick={() => setIsEditing((v) => !v)}
                    className="btn-gold mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm"
                  >
                    {isEditing ? <X className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
                    {isEditing ? 'Cancel' : 'Edit Profile'}
                  </button>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {!isOwnProfile && <FollowButton username={profile.username} />}
                  <ShareProfile username={profile.username} />
                  {isOwnProfile && (
                    <Link
                      to="/settings"
                      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-semibold text-gray-700 transition-colors hover:border-gold-500/60 hover:text-gold-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:border-white/10 dark:text-gray-200 dark:hover:text-gold-300"
                    >
                      Settings
                    </Link>
                  )}
                </div>

                {isOwnProfile && isEditing && (
                  <form onSubmit={handleUpdateProfile} className="mt-4 space-y-3 border-t border-gray-200 pt-4 dark:border-white/10">
                    <div className="grid grid-cols-2 gap-3">
                      <div><label htmlFor="e-first" className={lbl}>First name</label><input id="e-first" className={input} value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} /></div>
                      <div><label htmlFor="e-last" className={lbl}>Last name</label><input id="e-last" className={input} value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} /></div>
                    </div>
                    <div><label htmlFor="e-bio" className={lbl}>Bio</label><textarea id="e-bio" rows={3} className={input} value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} /></div>
                    <div><label htmlFor="e-loc" className={lbl}>Location</label><input id="e-loc" className={input} value={editForm.location} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} /></div>
                    <div><label htmlFor="e-col" className={lbl}>College / Organisation</label><input id="e-col" className={input} value={editForm.college} onChange={(e) => setEditForm({ ...editForm, college: e.target.value })} /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div><label htmlFor="e-br" className={lbl}>Branch</label><input id="e-br" className={input} value={editForm.branch} onChange={(e) => setEditForm({ ...editForm, branch: e.target.value })} /></div>
                      <div><label htmlFor="e-gy" className={lbl}>Grad year</label><input id="e-gy" type="number" className={input} value={editForm.graduationYear} onChange={(e) => setEditForm({ ...editForm, graduationYear: e.target.value })} /></div>
                    </div>
                    <div><label htmlFor="e-li" className={lbl}>LinkedIn</label><input id="e-li" type="url" className={input} value={editForm.linkedIn} onChange={(e) => setEditForm({ ...editForm, linkedIn: e.target.value })} /></div>
                    <div><label htmlFor="e-gh" className={lbl}>GitHub</label><input id="e-gh" type="url" className={input} value={editForm.github} onChange={(e) => setEditForm({ ...editForm, github: e.target.value })} /></div>
                    <button type="submit" disabled={isUpdating} className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60">
                      {isUpdating ? 'Saving…' : 'Save Changes'}
                    </button>
                  </form>
                )}
              </div>
            </section>

            {/* Badges */}
            <Card title={<><Medal className="h-4 w-4 text-gold-500" /> Badges <span className="rounded-full bg-gold-400/20 px-1.5 text-xs text-gold-800 dark:text-gold-300">{profile.badges.length}</span></>}>
              {profile.badges.length === 0 ? (
                <Empty icon={<Medal className="h-8 w-8" />} title="No badges yet" hint={isOwnProfile ? 'Solve problems, keep a streak and enter contests to earn badges.' : 'This user has not earned any badges yet.'} />
              ) : (
                <ul className="grid grid-cols-3 gap-3">
                  {profile.badges.map((b, i) => (
                    <li key={`${b.name}-${i}`} className="group relative flex flex-col items-center text-center" title={`${b.name}${b.description ? ` — ${b.description}` : ''}${b.earnedAt ? ` (${fullDate(b.earnedAt)})` : ''}`}>
                      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-300 to-gold-600 text-ink-950 shadow-gold-sm ring-1 ring-gold-300/50 transition-transform group-hover:-translate-y-0.5 group-hover:scale-105">
                        {b.iconUrl && /^https?:|^data:|^\//.test(b.iconUrl)
                          ? <img src={b.iconUrl} alt="" className="h-9 w-9 object-contain" loading="lazy" />
                          : <Award className="h-7 w-7" />}
                      </span>
                      <span className="mt-1.5 line-clamp-2 text-[11px] font-semibold leading-tight text-gray-700 dark:text-gray-200">{b.name}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {/* Skills */}
            <Card title={<><Hash className="h-4 w-4 text-gold-500" /> Skills</>}>
              {skills.length === 0 ? (
                <Empty icon={<Code2 className="h-8 w-8" />} title="No skills yet" hint="Solved topics show up here." />
              ) : (
                <ul className="flex flex-wrap gap-1.5">
                  {skills.slice(0, 24).map((s) => (
                    <li key={s.topic}>
                      <Link
                        to={`/problems?tags=${encodeURIComponent(s.topic)}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700 transition-colors hover:border-gold-500/60 hover:bg-gold-400/10 dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-200"
                      >
                        {s.topic}
                        <span className="rounded-full bg-gold-400/25 px-1.5 text-[11px] font-bold tabular-nums text-gold-800 dark:text-gold-300">{s.solved}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {/* Leaderboard */}
            <Card title={<><Trophy className="h-4 w-4 text-gold-500" /> Top rated</>}>
              <div role="tablist" aria-label="Leaderboard" className="mb-3 flex rounded-xl border border-gray-200 p-0.5 dark:border-white/10">
                {([['topContest', 'Contest'], ['topGame', 'Game'], ['topRapidFire', 'Rapid']] as const).map(([k, l]) => (
                  <button key={k} role="tab" type="button" aria-selected={lbTab === k} onClick={() => setLbTab(k)}
                    className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-bold transition-colors ${lbTab === k ? 'bg-gold-400 text-ink-950' : 'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'}`}>
                    {l}
                  </button>
                ))}
              </div>
              {lb.length === 0 ? (
                <p className="py-4 text-center text-xs text-gray-500 dark:text-gray-400">No ratings yet</p>
              ) : (
                <ol className="space-y-1">
                  {lb.slice(0, 5).map((u: any, i: number) => (
                    <li key={u._id}>
                      <button type="button" onClick={() => navigate(`/profile/${u.username}`)}
                        className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-gold-400/10">
                        <span className={`w-5 text-center text-xs font-extrabold tabular-nums ${i === 0 ? 'text-gold-500' : 'text-gray-400'}`}>{i + 1}</span>
                        <Avatar name={u.username} src={u.profile?.avatar} size="xs" ring={false} />
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-800 dark:text-gray-100">{u.username}</span>
                        <span className="text-sm font-bold tabular-nums text-gold-700 dark:text-gold-300">{u.ratings?.[lbKey]}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              )}
              <div className="mt-2 text-right">
                <Link to={lbTab === 'topContest' ? '/contest/leaderboard' : lbTab === 'topGame' ? '/game/leaderboard' : '/rapidfire/leaderboard'} className="text-xs font-bold text-gold-700 hover:underline dark:text-gold-300">View all</Link>
              </div>
            </Card>
          </aside>

          {/* ================= RIGHT ================= */}
          <main className="min-w-0 space-y-6 lg:col-span-8 xl:col-span-9">
            {/* Solved + quick stats */}
            <Card title={<><CheckCircle2 className="h-4 w-4 text-gold-500" /> Problems solved</>}>
              <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
                <DifficultyDonut solved={solved} totals={totals} />
                <div className="w-full min-w-0 flex-1 space-y-3">
                  {([['easy', 'Easy', 'bg-emerald-500', 'text-emerald-600 dark:text-emerald-400'], ['medium', 'Medium', 'bg-gold-400', 'text-gold-700 dark:text-gold-300'], ['hard', 'Hard', 'bg-red-500', 'text-red-600 dark:text-red-400']] as const).map(([k, label, bar, text]) => {
                    const all = Math.max(totals[k], solved[k]);
                    return (
                      <div key={k}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className={`font-bold ${text}`}>{label}</span>
                          <span className="tabular-nums text-gray-600 dark:text-gray-300"><span className="font-bold text-gray-900 dark:text-white">{solved[k]}</span> / {all}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-white/[0.07]" role="progressbar" aria-label={`${label} solved`} aria-valuemin={0} aria-valuemax={all} aria-valuenow={solved[k]}>
                          <div className={`h-full rounded-full ${bar} transition-all duration-700`} style={{ width: `${all ? Math.min(100, (solved[k] / all) * 100) : 0}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="grid w-full grid-cols-3 gap-2 sm:w-auto sm:grid-cols-1">
                  {[['Acceptance', `${accRate}%`], ['Submissions', stats.totalSubmissions.toLocaleString()], ['Attempted', stats.problemsAttempted || solvedTotal]].map(([l, v]) => (
                    <div key={l as string} className="rounded-xl border border-gray-200 bg-gray-50/70 px-3 py-2 text-center dark:border-white/10 dark:bg-white/[0.03] sm:min-w-[110px] sm:text-left">
                      <div className="text-base font-extrabold tabular-nums text-gray-900 dark:text-white">{v}</div>
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">{l}</div>
                    </div>
                  ))}
                </div>
              </div>
              {solvedTotal === 0 && (
                <p className="mt-4 rounded-xl border border-dashed border-gold-500/40 bg-gold-400/[0.06] px-4 py-3 text-center text-sm text-gray-700 dark:text-gray-300">
                  {isOwnProfile ? 'You haven\u2019t solved a problem yet. ' : 'No problems solved yet. '}
                  {isOwnProfile && <Link to="/problems" className="font-bold text-gold-700 hover:underline dark:text-gold-300">Start with an Easy one →</Link>}
                </p>
              )}
            </Card>

            {/* Contest rating */}
            <Card
              title={<><Trophy className="h-4 w-4 text-gold-500" /> Contest rating</>}
              action={<Link to="/contest" className="text-xs font-bold text-gold-700 hover:underline dark:text-gold-300">Contests</Link>}
            >
              <div className="mb-4 flex flex-wrap items-end gap-x-8 gap-y-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Rating</div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold tabular-nums text-gray-900 dark:text-white">{ratings.contestRating}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-xs font-bold ${tier.chip}`}>{tier.name}</span>
                  </div>
                </div>
                {[['Peak', peak], ['Contests', profile.contestHistory.length], ['Best rank', bestRank ? `#${bestRank}` : '—']].map(([l, v]) => (
                  <div key={l as string}>
                    <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">{l}</div>
                    <div className="text-xl font-extrabold tabular-nums text-gray-900 dark:text-white">{v}</div>
                  </div>
                ))}
              </div>
              {ratingPoints.length > 0 ? (
                <RatingChart points={ratingPoints} />
              ) : (
                <Empty icon={<Trophy className="h-8 w-8" />} title="No contests yet" hint="Participate in a contest to start building your rating curve." cta={{ to: '/contest', label: 'Browse contests' }} />
              )}
            </Card>

            {/* Game ratings */}
            <div className="grid gap-6 sm:grid-cols-2">
              <Card title={<><Swords className="h-4 w-4 text-gold-500" /> Game rating</>}>
                <div className="flex items-end justify-between">
                  <span className="text-3xl font-extrabold tabular-nums text-gray-900 dark:text-white">{ratings.gameRating}</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">Rank #{ranking?.gameRank ?? '—'}</span>
                </div>
                <div className="mt-3 flex justify-between text-sm text-gray-600 dark:text-gray-300">
                  <span>Games <b className="text-gray-900 dark:text-white">{profile.gameHistory.length || stats.gamesPlayed || 0}</b></span>
                  <span>Win rate <b className="text-emerald-600 dark:text-emerald-400">{gameWinRate}%</b></span>
                </div>
              </Card>
              <Card title={<><Zap className="h-4 w-4 text-gold-500" /> Rapid fire rating</>}>
                <div className="flex items-end justify-between">
                  <span className="text-3xl font-extrabold tabular-nums text-gray-900 dark:text-white">{ratings.rapidFireRating}</span>
                </div>
                <div className="mt-3 flex justify-between text-sm text-gray-600 dark:text-gray-300">
                  <span>Games <b className="text-gray-900 dark:text-white">{rfPlayed}</b></span>
                  <span>Win rate <b className="text-emerald-600 dark:text-emerald-400">{rfWinRate}%</b></span>
                </div>
              </Card>
            </div>

            {/* Heatmap */}
            <SubmissionCalendar submissions={profile.submissions.map((s) => ({ date: s.date, status: s.status }))} />

            <div className="grid gap-6 xl:grid-cols-2">
              {/* Recent accepted */}
              <Card title={<><Target className="h-4 w-4 text-gold-500" /> Recent accepted</>}>
                {profile.recentAccepted.length === 0 ? (
                  <Empty icon={<Target className="h-8 w-8" />} title="Nothing accepted yet" hint="Accepted solutions will appear here." cta={isOwnProfile ? { to: '/problems', label: 'Solve a problem' } : undefined} />
                ) : (
                  <ul className="divide-y divide-gray-100 dark:divide-white/[0.06]">
                    {profile.recentAccepted.slice(0, 8).map((a, i) => (
                      <li key={`${a.problem._id}-${i}`}>
                        <Link to={`/problems/${a.problem._id}`} className="flex items-center gap-3 py-2.5 transition-colors hover:text-gold-700 dark:hover:text-gold-300">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-900 dark:text-gray-100">{a.problem.title}</span>
                          <span className={`hidden rounded-full border px-2 py-0.5 text-[10px] font-semibold sm:inline ${DIFFICULTY_STYLES[a.problem.difficulty] || ''}`}>{a.problem.difficulty}</span>
                          <time className="shrink-0 text-xs text-gray-500 dark:text-gray-400" dateTime={a.date} title={fullDate(a.date)}>{timeAgo(a.date)}</time>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              {/* Activity */}
              <Card title={<><Activity className="h-4 w-4 text-gold-500" /> Recent activity</>}>
                {profile.recentActivities.length === 0 ? (
                  <Empty icon={<Activity className="h-8 w-8" />} title="No activity yet" hint="Submissions, contests and games will show up here." />
                ) : (
                  <ol className="relative space-y-3 border-l border-gold-500/30 pl-4">
                    {[...profile.recentActivities].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 7).map((a, i) => (
                      <li key={i} className="relative">
                        <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-gold-400 ring-4 ring-white dark:ring-ink-800" />
                        <p className="text-sm text-gray-800 dark:text-gray-200">{a.message}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400"><span className="capitalize">{a.type}</span> · {timeAgo(a.date)}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </Card>
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
              <Card title={<><Swords className="h-4 w-4 text-gold-500" /> Recent games</>}>
                {profile.gameHistory.length === 0 ? (
                  <Empty icon={<Swords className="h-8 w-8" />} title="No games played" hint="Challenge someone in Game mode." cta={isOwnProfile ? { to: '/game', label: 'Play a game' } : undefined} />
                ) : (
                  <ul className="divide-y divide-gray-100 dark:divide-white/[0.06]">
                    {[...profile.gameHistory].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5).map((g, i) => (
                      <li key={i} className="flex items-center gap-3 py-2.5">
                        <span className={`w-12 rounded-md px-1.5 py-0.5 text-center text-[11px] font-extrabold uppercase ${g.result === 'win' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : g.result === 'lose' ? 'bg-red-500/15 text-red-700 dark:text-red-300' : 'bg-gray-500/15 text-gray-600 dark:text-gray-300'}`}>{g.result === 'lose' ? 'loss' : g.result}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">vs {g.opponent?.username || 'Unknown'}</p>
                          <p className="truncate text-xs text-gray-500 dark:text-gray-400">{g.problem?.title || 'Problem'} · {timeAgo(g.date)}</p>
                        </div>
                        <span className={`text-sm font-bold tabular-nums ${g.ratingChange >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>{g.ratingChange >= 0 ? '+' : ''}{g.ratingChange}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card title={<><Award className="h-4 w-4 text-gold-500" /> Contest history</>}>
                {recentContests.length === 0 ? (
                  <Empty icon={<Award className="h-8 w-8" />} title="No contests participated" />
                ) : (
                  <ul className="divide-y divide-gray-100 dark:divide-white/[0.06]">
                    {recentContests.map((c, i) => (
                      <li key={i} className="flex items-center gap-3 py-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">{c.contest?.name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Rank #{c.rank} · {c.score} pts · {timeAgo(c.date)}</p>
                        </div>
                        <span className={`text-sm font-bold tabular-nums ${c.ratingChange >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>{c.ratingChange >= 0 ? '+' : ''}{c.ratingChange || 0}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </main>
        </div>
      </div>

      {/* Avatar modal */}
      {showAvatarModal && isOwnProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Choose your avatar" onClick={() => setShowAvatarModal(false)}>
          <div className={`${SURFACE} relative w-full max-w-md p-6`} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="absolute right-3 top-3 rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10" onClick={() => setShowAvatarModal(false)} aria-label="Close"><X className="h-5 w-5" /></button>
            <h2 className="mb-4 text-center text-lg font-bold text-gray-900 dark:text-white">Choose your avatar</h2>
            <div className="mb-4 flex flex-wrap justify-center gap-4">
              {AVATARS.map((url, idx) => (
                <button key={url} type="button" disabled={imageUploading} onClick={() => pickAvatar(url)}
                  className={`h-16 w-16 overflow-hidden rounded-full border-2 p-0.5 transition-all hover:border-gold-500 ${profile.profile.avatar === url ? 'border-gold-500 ring-2 ring-gold-500' : 'border-gray-300 dark:border-white/20'}`}>
                  <img src={url} alt={`Avatar ${idx + 1}`} className="h-full w-full rounded-full object-cover" />
                </button>
              ))}
            </div>
            <button type="button" disabled={imageUploading} onClick={() => pickAvatar(`default:${profile.username.charAt(0).toUpperCase()}`)} className="w-full rounded-xl border border-gold-500/50 py-2 text-sm font-semibold text-gold-800 hover:bg-gold-400/10 dark:text-gold-300">Use initials</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
