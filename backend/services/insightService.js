import mongoose from 'mongoose';
import Discussion from '../models/Discussion.js';
import Problem from '../models/Problem.js';

const CACHE_TTL_MS = 60 * 1000;
const cache = new Map(); // problemId -> { at, data }

export function invalidateInsights(problemId) {
  if (problemId) cache.delete(String(problemId));
  else cache.clear();
}

const APPROACHES = [
  { name: 'Hash Map / Hash Set', re: /\b(hash\s?-?map|hash\s?-?set|hash\s?-?table|hashing|dictionary|unordered_map|unordered_set|hashmap|hashset|dict)\b/i },
  { name: 'Two Pointers', re: /\b(two[\s-]?pointers?|2[\s-]?pointers?|left and right pointer|fast and slow)\b/i },
  { name: 'Sliding Window', re: /\bsliding[\s-]?window\b/i },
  { name: 'Binary Search', re: /\bbinary[\s-]?search\b/i },
  { name: 'Sorting', re: /\b(sort|sorted|sorting)\b/i },
  { name: 'Dynamic Programming', re: /\b(dynamic programming|dp|memoization|memoisation|tabulation|memo)\b/i },
  { name: 'Greedy', re: /\bgreedy\b/i },
  { name: 'BFS / DFS / Graph', re: /\b(bfs|dfs|breadth[\s-]first|depth[\s-]first|graph|topological|union[\s-]?find|recursion|backtracking)\b/i },
  { name: 'Stack / Monotonic Stack', re: /\b(stack|monotonic)\b/i },
  { name: 'Heap / Priority Queue', re: /\b(heap|priority[\s-]?queue|min[\s-]?heap|max[\s-]?heap)\b/i },
  { name: 'Prefix Sum', re: /\b(prefix[\s-]?sum|cumulative sum|running sum|suffix)\b/i },
  { name: 'Bit Manipulation', re: /\b(bit[\s-]?manipulation|bitwise|bitmask|xor)\b/i },
  { name: 'Brute Force', re: /\b(brute[\s-]?force|naive|nested loops?)\b/i },
  { name: 'Math', re: /\b(math|mathematical|formula|modulo|gcd|arithmetic)\b/i },
];

const COMPLEXITY_RE = /O\s*\(\s*[^()\s][^()]{0,24}(?:\([^()]*\))?[^()]{0,10}\)/gi;
const SIGNAL_RE = /\b(better|best|optimal|optimi[sz]ed?|faster|efficient|improve[ds]?|alternative|instead|simpler|cleaner|trick|insight|key idea|approach|solution)\b/i;
const TIP_RE = /\b(edge[\s-]?cases?|pitfall|careful|beware|watch out|corner[\s-]?case|gotcha|mistake|overflow|duplicates?|empty|negative|tip|note that|don'?t forget|make sure|be careful)\b/i;

function clean(text) {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sentences(text) {
  return clean(text).split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length > 8);
}

function excerpt(text, max = 200) {
  const t = clean(text);
  return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t;
}

function complexityOf(text) {
  const matches = String(text || '').match(COMPLEXITY_RE);
  if (!matches) return null;
  return [...new Set(matches.map((m) => m.replace(/\s+/g, ' ').replace(/\(\s+/, '(').replace(/\s+\)/, ')')))].slice(0, 3).join(', ');
}

function esc(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildEntries(discussions) {
  const entries = [];
  for (const d of discussions) {
    const did = String(d._id);
    entries.push({
      discussionId: did,
      commentId: null,
      author: d.author?.username || 'unknown',
      text: `${d.title || ''}. ${d.content || ''}`,
      body: d.content || '',
      votes: (d.upvotes?.length || 0) - (d.downvotes?.length || 0),
      link: `/top/${did}`,
    });
    for (const c of d.comments || []) {
      entries.push({
        discussionId: did,
        commentId: String(c._id),
        author: c.author?.username || 'unknown',
        text: c.content || '',
        body: c.content || '',
        votes: (c.upvotes?.length || 0) - (c.downvotes?.length || 0),
        link: `/top/${did}#comment-${c._id}`,
      });
    }
  }
  return entries;
}

function analyze(entries) {
  const groups = new Map();
  const tips = [];
  for (const e of entries) {
    const text = clean(e.text);
    if (!text) continue;
    const signal = SIGNAL_RE.test(text) ? 2 : 0;
    const cx = complexityOf(e.text);
    const score = e.votes + signal + (cx ? 1 : 0);
    const source = {
      discussionId: e.discussionId,
      commentId: e.commentId,
      author: e.author,
      excerpt: excerpt(e.body || e.text),
      votes: e.votes,
      link: e.link,
    };
    if (TIP_RE.test(text) && source.excerpt) {
      const tipSentence = sentences(e.text).find((s) => TIP_RE.test(s)) || source.excerpt;
      tips.push({ text: excerpt(tipSentence, 200), author: e.author, votes: e.votes, link: e.link });
    }
    for (const a of APPROACHES) {
      if (!a.re.test(text)) continue;
      if (!groups.has(a.name)) groups.set(a.name, { name: a.name, items: [], complexities: new Map() });
      const g = groups.get(a.name);
      g.items.push({ source, score, sentences: sentences(e.text).filter((s) => a.re.test(s) || SIGNAL_RE.test(s)), cx });
      if (cx) g.complexities.set(cx, (g.complexities.get(cx) || 0) + 1 + Math.max(0, e.votes));
    }
  }

  const approaches = [...groups.values()].map((g) => {
    g.items.sort((a, b) => b.score - a.score);
    const picked = [];
    for (const it of g.items) {
      for (const s of it.sentences) {
        const short = s.length > 180 ? s.slice(0, 179) + '…' : s;
        if (!picked.includes(short)) picked.push(short);
        if (picked.length >= 2) break;
      }
      if (picked.length >= 2) break;
    }
    const best = [...g.complexities.entries()].sort((a, b) => b[1] - a[1])[0];
    return {
      name: g.name,
      summary: picked.join(' ') || g.items[0].source.excerpt,
      complexity: best ? best[0] : null,
      votes: g.items.reduce((n, i) => n + i.source.votes, 0),
      score: g.items.reduce((n, i) => n + i.score, 0),
      sources: g.items.map((i) => i.source),
    };
  });
  approaches.sort((a, b) => b.score - a.score || b.sources.length - a.sources.length);

  const seen = new Set();
  const uniqTips = tips
    .sort((a, b) => b.votes - a.votes)
    .filter((t) => (seen.has(t.link) ? false : (seen.add(t.link), true)))
    .slice(0, 8);
  return { approaches, tips: uniqTips };
}

async function aiSummary(problemTitle, approaches) {
  const key = process.env.GEMINI_API_KEY;
  if (!key || !approaches.length) return null;
  try {
    const material = approaches
      .slice(0, 6)
      .map((a) => `- ${a.name}${a.complexity ? ` (${a.complexity})` : ''}: ${a.sources.slice(0, 3).map((s) => s.excerpt).join(' | ')}`)
      .join('\n');
    const prompt = `You summarize community discussion for the coding problem "${problemTitle}". Based ONLY on the excerpts below, write a 2-4 sentence overall summary of the approaches the community suggests and how they compare. Do not include code and do not invent facts.\n\n${material}`;
    const model = process.env.GEMINI_HINT_MODEL || 'gemini-flash-latest';
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 300 },
      }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) return null;
    const data = await resp.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    const out = clean(text);
    return out ? out.slice(0, 1200) : null;
  } catch {
    return null;
  }
}

export async function getInsights(problemId) {
  const id = String(problemId);
  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;

  const problem = await Problem.findById(id).select('title tags').lean();
  if (!problem) return null;

  const rx = new RegExp(esc(problem.title), 'i');
  const discussions = await Discussion.find({
    $or: [
      { problem: problem._id },
      { problem: { $exists: false }, $or: [{ title: rx }, { tags: rx }] },
      { problem: null, $or: [{ title: rx }, { tags: rx }] },
    ],
  })
    .populate('author', 'username')
    .populate('comments.author', 'username')
    .lean();

  const entries = buildEntries(discussions);
  const { approaches, tips } = analyze(entries);
  const summary = await aiSummary(problem.title, approaches);

  const data = {
    problemId: id,
    problemTitle: problem.title,
    approaches,
    tips,
    totalComments: discussions.reduce((n, d) => n + (d.comments?.length || 0), 0),
    discussionCount: discussions.length,
    source: summary ? 'ai' : 'analysis',
    ...(summary ? { aiSummary: summary } : {}),
  };
  cache.set(id, { at: Date.now(), data });
  return data;
}

export async function addApproach(problemId, user, { content, title }) {
  if (!mongoose.Types.ObjectId.isValid(problemId)) return { status: 404, error: 'Problem not found' };
  const text = typeof content === 'string' ? content.trim() : '';
  if (!text) return { status: 400, error: 'Content is required' };
  if (text.length > 5000) return { status: 400, error: 'Content must be 5000 characters or fewer' };
  const problem = await Problem.findById(problemId).select('title tags').lean();
  if (!problem) return { status: 404, error: 'Problem not found' };

  let thread = await Discussion.findOne({ problem: problem._id, tags: 'approaches' });
  if (!thread) {
    thread = new Discussion({
      title: `Approaches & Insights: ${problem.title}`,
      content: `Share and discover approaches, optimizations and pitfalls for "${problem.title}".`,
      author: user._id,
      tags: ['approaches', ...(problem.tags || [])],
      problem: problem._id,
    });
  }
  const body = typeof title === 'string' && title.trim() ? `${title.trim().slice(0, 120)}\n${text}` : text;
  thread.comments.push({ content: body, author: user._id, createdAt: new Date() });
  await thread.save();
  const created = thread.comments[thread.comments.length - 1];
  invalidateInsights(problem._id);
  return {
    status: 201,
    data: {
      commentId: String(created._id),
      discussionId: String(thread._id),
      link: `/top/${thread._id}#comment-${created._id}`,
    },
  };
}
