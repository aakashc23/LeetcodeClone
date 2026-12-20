import express from 'express';
import User from '../models/User.js';
import Problem from '../models/Problem.js';

const router = express.Router();

// Rank lookups count users with more solves; keep that cheap.
User.collection.createIndex({ 'stats.problemsSolved.total': -1 }).catch(() => {});

export const escapeXml = (v) =>
  String(v ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const THEMES = {
  dark: { bg: '#0b0b0d', bg2: '#15130a', border: '#3a3110', text: '#f5f5f4', muted: '#a8a29e', gold: '#f5c518', track: '#26231a', easy: '#22c55e', medium: '#f5c518', hard: '#ef4444' },
  light: { bg: '#ffffff', bg2: '#fffbeb', border: '#e7d9a6', text: '#1c1917', muted: '#78716c', gold: '#b88a00', track: '#efe8cf', easy: '#16a34a', medium: '#c99a00', hard: '#dc2626' },
};
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

// Published problem counts per difficulty, cached briefly
let totalsCache = { at: 0, data: null };
async function publishedTotals() {
  if (totalsCache.data && Date.now() - totalsCache.at < 5 * 60 * 1000) return totalsCache.data;
  const rows = await Problem.aggregate([{ $match: { isPublished: true } }, { $group: { _id: '$difficulty', n: { $sum: 1 } } }]);
  const data = { Easy: 0, Medium: 0, Hard: 0 };
  for (const r of rows) if (r._id in data) data[r._id] = r.n;
  totalsCache = { at: Date.now(), data };
  return data;
}

const fmtNum = (n) => (Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '0');

export function renderCard(d, themeName) {
  const t = THEMES[themeName] || THEMES.dark;
  const name = d.username.length > 22 ? `${d.username.slice(0, 21)}…` : d.username;
  const bar = (label, solved, total, color, y) => {
    const w = 150;
    const pct = total > 0 ? Math.min(1, solved / total) : 0;
    return `<text x="250" y="${y}" font-size="11" fill="${t.muted}">${label}</text>
    <rect x="296" y="${y - 8}" width="${w}" height="6" rx="3" fill="${t.track}"/>
    <rect x="296" y="${y - 8}" width="${Math.max(pct > 0 ? 6 : 0, w * pct)}" height="6" rx="3" fill="${color}"/>
    <text x="456" y="${y}" font-size="11" fill="${t.text}" font-weight="600">${solved}<tspan fill="${t.muted}" font-weight="400">/${total}</tspan></text>`;
  };
  const stat = (label, value, x, y) =>
    `<text x="${x}" y="${y}" font-size="15" font-weight="700" fill="${t.text}">${escapeXml(value)}</text><text x="${x}" y="${y + 13}" font-size="9.5" fill="${t.muted}" letter-spacing="0.6">${escapeXml(label)}</text>`;
  const title = `${d.username} on CodeThrone: ${d.solved} problems solved`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="495" height="195" viewBox="0 0 495 195" font-family="${FONT}" role="img" aria-label="${escapeXml(title)}">
  <title>${escapeXml(title)}</title>
  <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.bg}"/><stop offset="1" stop-color="${t.bg2}"/></linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde047"/><stop offset="1" stop-color="#ca8a04"/></linearGradient></defs>
  <rect x="0.5" y="0.5" width="494" height="194" rx="12" fill="url(#bg)" stroke="${t.border}"/>
  <rect x="0" y="12" width="3" height="171" rx="1.5" fill="url(#gold)"/>
  <text x="22" y="32" font-size="15" font-weight="700" fill="${t.text}">${escapeXml(name)}</text>
  <text x="22" y="48" font-size="10" fill="${t.gold}" letter-spacing="1.4" font-weight="700">CODETHRONE</text>
  <text x="472" y="32" font-size="10" text-anchor="end" fill="${t.muted}">Rank</text>
  <text x="472" y="48" font-size="14" text-anchor="end" font-weight="700" fill="${t.gold}">#${fmtNum(d.rank)}</text>
  <g>
    <circle cx="75" cy="102" r="38" fill="none" stroke="${t.track}" stroke-width="7"/>
    <circle cx="75" cy="102" r="38" fill="none" stroke="${t.gold}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(2 * Math.PI * 38 * d.pct).toFixed(1)} ${(2 * Math.PI * 38).toFixed(1)}" transform="rotate(-90 75 102)"/>
    <text x="75" y="103" font-size="22" font-weight="800" text-anchor="middle" fill="${t.text}">${fmtNum(d.solved)}</text>
    <text x="75" y="118" font-size="9.5" text-anchor="middle" fill="${t.muted}">solved</text>
  </g>
  ${bar('Easy', d.easy, d.totals.Easy, t.easy, 78)}
  ${bar('Medium', d.medium, d.totals.Medium, t.medium, 98)}
  ${bar('Hard', d.hard, d.totals.Hard, t.hard, 118)}
  <line x1="22" y1="148" x2="473" y2="148" stroke="${t.border}" stroke-width="1"/>
  ${stat('CONTEST', fmtNum(d.contest), 22, 168)}
  ${stat('BATTLE', fmtNum(d.battle), 124, 168)}
  ${stat('STREAK', `${d.streak} day${d.streak === 1 ? '' : 's'}`, 226, 168)}
  ${stat('MAX STREAK', `${d.maxStreak} day${d.maxStreak === 1 ? '' : 's'}`, 346, 168)}
</svg>`;
}

const notFoundSvg = (theme, name) => {
  const t = THEMES[theme] || THEMES.dark;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="495" height="80" viewBox="0 0 495 80" font-family="${FONT}" role="img" aria-label="User not found"><rect x="0.5" y="0.5" width="494" height="79" rx="12" fill="${t.bg}" stroke="${t.border}"/><text x="22" y="36" font-size="14" font-weight="700" fill="${t.text}">User not found</text><text x="22" y="56" font-size="11" fill="${t.muted}">${escapeXml(String(name).slice(0, 40))} · CodeThrone</text></svg>`;
};

router.get('/:username', async (req, res) => {
  const theme = req.query.theme === 'light' ? 'light' : 'dark';
  res.type('image/svg+xml; charset=utf-8');
  try {
    let uname = String(req.params.username || '').trim();
    if (uname.toLowerCase().endsWith('.svg')) uname = uname.slice(0, -4);
    const send404 = () => {
      res.set('Cache-Control', 'public, max-age=60');
      return res.status(404).send(notFoundSvg(theme, uname));
    };
    if (!/^[a-zA-Z0-9_]{1,40}$/.test(uname)) return send404();
    const fields =
      'username stats.problemsSolved stats.currentStreak stats.maxStreak ratings.contestRating ratings.gameRating';
    let u = await User.findOne({ username: uname }).select(fields).lean();
    if (!u) {
      u = await User.findOne({ username: uname }).collation({ locale: 'en', strength: 2 }).select(fields).lean();
    }
    if (!u) return send404();
    const solved = u.stats?.problemsSolved?.total || 0;
    const [totals, ahead] = await Promise.all([
      publishedTotals(),
      User.countDocuments({ 'stats.problemsSolved.total': { $gt: solved } }),
    ]);
    const totalAll = totals.Easy + totals.Medium + totals.Hard;
    const svg = renderCard(
      {
        username: u.username,
        solved,
        easy: u.stats?.problemsSolved?.easy || 0,
        medium: u.stats?.problemsSolved?.medium || 0,
        hard: u.stats?.problemsSolved?.hard || 0,
        totals,
        pct: totalAll > 0 ? Math.min(1, solved / totalAll) : 0,
        contest: u.ratings?.contestRating ?? 1200,
        battle: u.ratings?.gameRating ?? 1200,
        streak: u.stats?.currentStreak || 0,
        maxStreak: u.stats?.maxStreak || 0,
        rank: ahead + 1,
      },
      theme
    );
    res.set('Cache-Control', 'public, max-age=1800');
    res.send(svg);
  } catch (e) {
    console.error('card error:', e);
    res.status(500).send(notFoundSvg(theme, 'error'));
  }
});

export default router;
