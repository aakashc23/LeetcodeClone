import Problem from '../models/Problem.js';
import User from '../models/User.js';

const DIFF_RANK = { Easy: 0, Medium: 1, Hard: 2 };
export const VISIBLE_PROBLEM_FILTER = { isPublished: true, visibility: { $ne: 'private' } };
export const PROBLEM_CARD_FIELDS = 'title difficulty serialNumber tags acceptanceRate';

/**
 * Curated plans. Problems are chosen dynamically from published problems so plans work on any
 * database. selector: tags (case-insensitive, any-of), difficulties, quota {Easy,Medium,Hard} (max per
 * difficulty), max. sections: 'day' (perDay problems per section) or 'tier' (Easy / Medium / Hard).
 */
export const STUDY_PLANS = [
  {
    slug: 'beginners-first-10',
    title: "Beginner's First 10",
    tagline: 'Your warm-up lap: ten approachable problems to build momentum.',
    description: 'New to timed problem solving? Start with a gentle set of easy problems that teach you how to read a statement, trace an example by hand and write clean first solutions. One or two problems a day is plenty.',
    level: 'Beginner', icon: 'sprout', color: 'emerald',
    selector: { difficulties: ['Easy'], max: 10 },
    sections: 'day', perDay: 2
  },
  {
    slug: 'arrays-hashing-foundations',
    title: 'Arrays & Hashing Foundations',
    tagline: 'The two data structures behind most first-round questions.',
    description: 'Learn to trade memory for speed. These problems drill index arithmetic, frequency counting, lookup tables and prefix sums so you instinctively reach for a map when a nested loop shows up.',
    level: 'Beginner', icon: 'layers', color: 'gold',
    selector: { tags: ['Array', 'Hash Table', 'Prefix Sum', 'Sorting', 'String', 'Matrix'], max: 14 },
    sections: 'day', perDay: 2
  },
  {
    slug: 'two-pointers-sliding-window',
    title: 'Two Pointers & Sliding Window',
    tagline: 'Turn quadratic scans into a single clean pass.',
    description: 'Master moving boundaries: converging pointers on sorted data, fast and slow pointers, and windows that grow and shrink while keeping an invariant. Essential for string and subarray questions.',
    level: 'Intermediate', icon: 'move-horizontal', color: 'sky',
    selector: { tags: ['Two Pointers', 'Sliding Window', 'Binary Search', 'Linked List', 'String'], max: 12 },
    sections: 'tier'
  },
  {
    slug: 'trees-and-graphs',
    title: 'Trees & Graphs',
    tagline: 'Traverse, search and connect: BFS, DFS and friends.',
    description: 'Walk through hierarchical and networked data. You will practise recursion on trees, breadth-first and depth-first search, topological ordering and disjoint sets until traversals feel automatic.',
    level: 'Intermediate', icon: 'git-branch', color: 'violet',
    selector: { tags: ['Tree', 'Binary Tree', 'Graph', 'Breadth-First Search', 'BFS', 'Depth-First Search', 'DFS', 'Topological Sort', 'Union Find', 'Recursion'], max: 16 },
    sections: 'tier'
  },
  {
    slug: 'dynamic-programming-path',
    title: 'Dynamic Programming Path',
    tagline: 'From overlapping subproblems to confident state design.',
    description: 'A guided climb through dynamic programming: define the state, write the recurrence, then optimise memory. Problems are ordered from friendly one-dimensional warm-ups to harder multi-state puzzles.',
    level: 'Advanced', icon: 'brain', color: 'orange',
    selector: { tags: ['Dynamic Programming', 'Divide and Conquer', 'Recursion', 'Math'], max: 14 },
    sections: 'tier'
  },
  {
    slug: 'interview-crash-course',
    title: 'Interview Crash Course',
    tagline: 'Two weeks, one balanced essentials set, no fluff.',
    description: 'Short on time? This plan mixes the highest-value topics (arrays, strings, hashing, stacks, search, graphs and DP) with a deliberate easy/medium/hard ratio, scheduled as roughly two problems per day for two weeks.',
    level: 'Intermediate', icon: 'rocket', color: 'rose',
    selector: { quota: { Easy: 8, Medium: 14, Hard: 6 }, max: 28 },
    sections: 'day', perDay: 2
  }
];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function sortProblems(list) {
  return list.sort((a, b) =>
    (DIFF_RANK[a.difficulty] ?? 3) - (DIFF_RANK[b.difficulty] ?? 3) ||
    (a.serialNumber ?? 1e9) - (b.serialNumber ?? 1e9) ||
    String(a._id).localeCompare(String(b._id)));
}

async function resolvePlan(def) {
  const q = { ...VISIBLE_PROBLEM_FILTER };
  const sel = def.selector || {};
  if (sel.tags?.length) q.tags = { $in: sel.tags.map((t) => new RegExp(`^${esc(t)}$`, 'i')) };
  if (sel.difficulties?.length) q.difficulty = { $in: sel.difficulties };
  let docs = await Problem.find(q).select(PROBLEM_CARD_FIELDS).sort({ serialNumber: 1, _id: 1 }).lean();
  if (sel.quota) {
    const used = { Easy: 0, Medium: 0, Hard: 0 };
    docs = docs.filter((d) => {
      const cap = sel.quota[d.difficulty];
      if (cap == null || used[d.difficulty] >= cap) return false;
      used[d.difficulty]++;
      return true;
    });
  }
  if (sel.max) docs = docs.slice(0, sel.max);
  sortProblems(docs);

  const sections = [];
  if (def.sections === 'tier') {
    for (const d of ['Easy', 'Medium', 'Hard']) {
      const ps = docs.filter((p) => p.difficulty === d);
      if (ps.length) sections.push({ title: d === 'Easy' ? 'Warm-up (Easy)' : d === 'Medium' ? 'Core practice (Medium)' : 'Stretch (Hard)', problems: ps });
    }
  } else {
    const per = def.perDay || 2;
    for (let i = 0; i < docs.length; i += per) sections.push({ title: `Day ${i / per + 1}`, problems: docs.slice(i, i + per) });
  }
  const mix = { Easy: 0, Medium: 0, Hard: 0 };
  for (const p of docs) if (p.difficulty in mix) mix[p.difficulty]++;
  const { selector, sections: _s, perDay, ...meta } = def;
  const daily = def.sections === 'day';
  return { ...meta, problemCount: docs.length, difficultyMix: mix, estimatedDays: daily ? sections.length : Math.max(1, Math.ceil(docs.length / 2)), sections, daily };
}

let cache = { at: 0, plans: null };
export async function getResolvedPlans() {
  if (cache.plans && Date.now() - cache.at < 60_000) return cache.plans;
  const plans = (await Promise.all(STUDY_PLANS.map(resolvePlan))).filter((p) => p.problemCount > 0);
  cache = { at: Date.now(), plans };
  return plans;
}

/** Set of problem id strings the user has solved (solvedProblems + accepted submissions). */
export async function getSolvedSet(userId) {
  if (!userId) return new Set();
  const u = await User.findById(userId).select('solvedProblems submissions.problem submissions.status').lean();
  const set = new Set((u?.solvedProblems || []).map(String));
  for (const s of u?.submissions || []) if (s.status === 'accepted' && s.problem) set.add(String(s.problem));
  return set;
}
