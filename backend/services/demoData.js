// Demo-data service: idempotent seeding / removal of CodeThrone demo records.
// Used by backend/seed.js (CLI) and routes/demoData.js (Admin Dashboard button).
// No DB connection handling, process.exit or top-level await here: the caller owns the connection.
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Problem from '../models/Problem.js';
import Discussion from '../models/Discussion.js';
import Announcement from '../models/Announcement.js';
import Contest from '../models/Contest.js';
import ProblemOfTheDay from '../models/ProblemOfTheDay.js';
import { invalidateInsights } from './insightService.js';
import MCQQuestion from '../models/MCQQuestion.js';
import ChatRoom from '../models/ChatRoom.js';
import Message from '../models/Message.js';
import Game from '../models/Game.js';
import RapidFireGame from '../models/RapidFireGame.js';
import { RedeemItem } from '../models/Redeem.js';
import {
  DEMO_DOMAIN, ADMIN_PASSWORD, USER_PASSWORD, mkUser, P,
  cppT, pyT, javaT, cT, C_INC, CPP_ARR, PY_ARR, JAVA_ARR, C_ARR,
} from './demoTemplates.js';
import { PROBLEMS_EXTRA, APPROACHES_EXTRA, PROBLEM_IDEAS_EXTRA } from './demoProblemsMore.js';
import { USERS_MORE, GEN_MORE, GENERAL_EXTRA, CHAT_MORE, LISTS_MORE } from './demoCommunityMore.js';

export { DEMO_DOMAIN, ADMIN_PASSWORD, USER_PASSWORD };

const DAY = 24 * 60 * 60 * 1000;

// Run fn over items with at most `limit` calls in flight. On a hosted database each query costs a
// network round trip, so the seed overlaps independent writes instead of awaiting them one by one.
async function pmap(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => { while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); } };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}
const daysAgo = (d, extraHours = 0) => new Date(Date.now() - d * DAY + extraHours * 3600 * 1000);

// ---------------------------------------------------------------------------
// USERS
// ---------------------------------------------------------------------------
const BASE_USERS = [
  {
    key: 'admin', username: 'demo_admin', email: `admin${DEMO_DOMAIN}`, password: ADMIN_PASSWORD, role: 'admin',
    profile: { firstName: 'Demo', lastName: 'Admin', bio: 'Platform administrator (demo account).', location: 'Mumbai, India' },
    stats: { problemsSolved: { total: 8, easy: 3, medium: 3, hard: 2 }, problemsAttempted: 8, totalSubmissions: 20, correctSubmissions: 16, accuracy: 80, currentStreak: 3, maxStreak: 9 },
    ratings: { gameRating: 1500, contestRating: 1520, rapidFireRating: 1480 }, coins: 500,
  },
  {
    key: 'aakash', username: 'aakash_dev', email: `aakash${DEMO_DOMAIN}`, password: USER_PASSWORD, role: 'user',
    profile: { firstName: 'Aakash', lastName: 'Mehta', college: 'IIT Bombay', branch: 'CSE', graduationYear: 2026, bio: 'Grinding DP and graphs.', location: 'Mumbai, India' },
    stats: { problemsSolved: { total: 142, easy: 60, medium: 64, hard: 18 }, problemsAttempted: 175, totalSubmissions: 410, correctSubmissions: 268, accuracy: 65, currentStreak: 14, maxStreak: 41, gamesPlayed: 30, gamesWon: 19, gamesLost: 9, gamesTied: 2, contestsPlayed: 12 },
    ratings: { gameRating: 1710, contestRating: 1685, rapidFireRating: 1620, globalRank: 42, percentile: 97 }, coins: 1240,
  },
  {
    key: 'priya', username: 'priya_codes', email: `priya${DEMO_DOMAIN}`, password: USER_PASSWORD, role: 'user',
    profile: { firstName: 'Priya', lastName: 'Sharma', college: 'NIT Trichy', branch: 'IT', graduationYear: 2025, bio: 'Python lover. Sliding window enthusiast.', location: 'Chennai, India' },
    stats: { problemsSolved: { total: 96, easy: 48, medium: 41, hard: 7 }, problemsAttempted: 120, totalSubmissions: 280, correctSubmissions: 175, accuracy: 62, currentStreak: 6, maxStreak: 22, gamesPlayed: 18, gamesWon: 10, gamesLost: 7, gamesTied: 1, contestsPlayed: 8 },
    ratings: { gameRating: 1540, contestRating: 1495, rapidFireRating: 1450, globalRank: 310, percentile: 88 }, coins: 760,
  },
  {
    key: 'rahul', username: 'rahul_algo', email: `rahul${DEMO_DOMAIN}`, password: USER_PASSWORD, role: 'user',
    profile: { firstName: 'Rahul', lastName: 'Verma', college: 'BITS Pilani', branch: 'ECE', graduationYear: 2027, bio: 'C++ and competitive programming.', location: 'Pilani, India' },
    stats: { problemsSolved: { total: 58, easy: 30, medium: 24, hard: 4 }, problemsAttempted: 80, totalSubmissions: 190, correctSubmissions: 104, accuracy: 55, currentStreak: 2, maxStreak: 11, gamesPlayed: 9, gamesWon: 4, gamesLost: 5, contestsPlayed: 4 },
    ratings: { gameRating: 1385, contestRating: 1340, rapidFireRating: 1300, globalRank: 920, percentile: 71 }, coins: 330,
  },
  {
    key: 'sneha', username: 'sneha_dsa', email: `sneha${DEMO_DOMAIN}`, password: USER_PASSWORD, role: 'user',
    profile: { firstName: 'Sneha', lastName: 'Iyer', college: 'VIT Vellore', branch: 'CSE', graduationYear: 2026, bio: 'Preparing for placements, one problem a day.', location: 'Bengaluru, India' },
    stats: { problemsSolved: { total: 27, easy: 18, medium: 8, hard: 1 }, problemsAttempted: 45, totalSubmissions: 96, correctSubmissions: 44, accuracy: 46, currentStreak: 1, maxStreak: 5, gamesPlayed: 3, gamesWon: 1, gamesLost: 2, contestsPlayed: 1 },
    ratings: { gameRating: 1245, contestRating: 1210, rapidFireRating: 1200, globalRank: 2100, percentile: 40 }, coins: 120,
  },
];

// ---------------------------------------------------------------------------
// EXTRA DEMO USERS (19 more). Key == username. Fake social links on purpose.
// ---------------------------------------------------------------------------

const EXTRA_USERS = [
  mkUser('ananya_gm', 'Ananya', 'Krishnan', { college: 'IISc Bangalore', branch: 'CSA', graduationYear: 2023, bio: 'Grandmaster-level problem setter. Software engineer working on search infrastructure. I love DP and elegant proofs.', location: 'Bengaluru, India' },
    { gameRating: 2450, contestRating: 2580, rapidFireRating: 2300, globalRank: 1, percentile: 99.9 }, 4800),
  mkUser('oleg_algo', 'Oleg', 'Petrov', { college: 'Novosibirsk State University', branch: 'Mathematics', graduationYear: 2021, bio: 'Graph theory enthusiast. Former ICPC regional finalist, now a backend engineer.', location: 'Novosibirsk, Russia' },
    { gameRating: 2330, contestRating: 2480, rapidFireRating: 2090, globalRank: 2, percentile: 99.8 }, 3900),
  mkUser('vikram_cp', 'Vikram', 'Rao', { college: 'IIIT Hyderabad', branch: 'CSE', graduationYear: 2024, bio: 'SDE at an e-commerce company. Weekly contests, bad puns and mock interviews.', location: 'Hyderabad, India' },
    { gameRating: 2210, contestRating: 2380, rapidFireRating: 2050, globalRank: 3, percentile: 99.5 }, 3400),
  mkUser('chen_wei', 'Wei', 'Chen', { college: 'Fudan University', branch: 'Computer Science', graduationYear: 2022, bio: 'Prefix sums are my love language. Writing short blog posts about contest patterns.', location: 'Shanghai, China' },
    { gameRating: 2240, contestRating: 2320, rapidFireRating: 2010, globalRank: 4, percentile: 99.3 }, 2900),
  mkUser('kenji_dev', 'Kenji', 'Tanaka', { college: 'University of Tokyo', branch: 'Information Science', graduationYear: 2022, bio: 'Backend engineer at a fintech startup. Python first, C++ when it matters.', location: 'Tokyo, Japan' },
    { gameRating: 2120, contestRating: 2290, rapidFireRating: 1980, globalRank: 6, percentile: 99 }, 2650),
  mkUser('alex_kim', 'Alex', 'Kim', { college: 'Seoul National University', branch: 'Electrical Engineering', graduationYear: 2024, bio: 'Climbing the rating ladder one virtual contest at a time.', location: 'Seoul, South Korea' },
    { gameRating: 1990, contestRating: 2040, rapidFireRating: 1940, globalRank: 12, percentile: 98 }, 2100),
  mkUser('maria_codes', 'Maria', 'Gonzalez', { college: 'Universidad Politecnica de Madrid', branch: 'Software Engineering', graduationYear: 2023, bio: 'Backend developer, mentor and mock interviewer. Ask me about hash maps.', location: 'Madrid, Spain' },
    { gameRating: 1960, contestRating: 2050, rapidFireRating: 1870, globalRank: 11, percentile: 98 }, 1900),
  mkUser('fatima_dsa', 'Fatima', 'Khan', { college: 'BITS Pilani Dubai', branch: 'CSE', graduationYear: 2025, bio: 'Rapid Fire addict. Preparing for new-grad roles.', location: 'Dubai, UAE' },
    { gameRating: 1700, contestRating: 1890, rapidFireRating: 1830, globalRank: 25, percentile: 95 }, 1500),
  mkUser('zara_stack', 'Zara', 'Ahmed', { college: 'University College London', branch: 'Computer Science', graduationYear: 2025, bio: 'Monotonic stack evangelist. Placement-year student.', location: 'London, UK' },
    { gameRating: 1790, contestRating: 1830, rapidFireRating: 1660, globalRank: 30, percentile: 94 }, 1350),
  mkUser('arjun_r', 'Arjun', 'Reddy', { college: 'NIT Warangal', branch: 'CSE', graduationYear: 2026, bio: 'Final year. Binary search on the answer is my favourite trick.', location: 'Warangal, India' },
    { gameRating: 1650, contestRating: 1760, rapidFireRating: 1580, globalRank: 48, percentile: 92 }, 980),
  mkUser('rohan_dp', 'Rohan', 'Gupta', { college: 'Jadavpur University', branch: 'IT', graduationYear: 2026, bio: 'Organising a 12 week DSA study group. DP, always DP.', location: 'Kolkata, India' },
    { gameRating: 1610, contestRating: 1720, rapidFireRating: 1540, globalRank: 55, percentile: 91 }, 1100),
  mkUser('neha_bytes', 'Neha', 'Kulkarni', { college: 'COEP Technological University', branch: 'Computer Engineering', graduationYear: 2025, bio: 'Writing up OA patterns. Coffee and coding.', location: 'Pune, India' },
    { gameRating: 1590, contestRating: 1640, rapidFireRating: 1520, globalRank: 90, percentile: 86 }, 870),
  mkUser('sofia_hacks', 'Sofia', 'Rossi', { college: 'Politecnico di Milano', branch: 'Computer Science', graduationYear: 2025, bio: 'Hackathon fan learning algorithms the structured way.', location: 'Milan, Italy' },
    { gameRating: 1570, contestRating: 1610, rapidFireRating: 1500, globalRank: 105, percentile: 84 }, 720),
  mkUser('ishaan_k', 'Ishaan', 'Kapoor', { college: 'Delhi Technological University', branch: 'ECE', graduationYear: 2026, bio: 'Learning graphs and recursion the hard way.', location: 'New Delhi, India' },
    { gameRating: 1480, contestRating: 1560, rapidFireRating: 1440, globalRank: 150, percentile: 79 }, 540),
  mkUser('karthik_s', 'Karthik', 'Subramanian', { college: 'PSG College of Technology', branch: 'CSE', graduationYear: 2026, bio: 'Placement season survivor. Currently recovering from burnout, one problem at a time.', location: 'Coimbatore, India' },
    { gameRating: 1470, contestRating: 1500, rapidFireRating: 1420, globalRank: 190, percentile: 75 }, 640),
  mkUser('liam_codes', 'Liam', 'OConnor', { college: 'Trinity College Dublin', branch: 'Computer Science', graduationYear: 2026, bio: 'C++ learner. Reporting bugs and writing feature requests.', location: 'Dublin, Ireland' },
    { gameRating: 1420, contestRating: 1450, rapidFireRating: 1390, globalRank: 260, percentile: 68 }, 410),
  mkUser('tanvi_ml', 'Tanvi', 'Joshi', { college: 'Gujarat University', branch: 'AI and ML', graduationYear: 2027, bio: 'Python and machine learning student discovering DSA.', location: 'Ahmedabad, India' },
    { gameRating: 1330, contestRating: 1380, rapidFireRating: 1310, globalRank: 520, percentile: 58 }, 260),
  mkUser('dev_patel', 'Dev', 'Patel', { college: 'Nirma University', branch: 'IT', graduationYear: 2027, bio: 'Second year. Learning one pattern per week.', location: 'Surat, India' },
    { gameRating: 1260, contestRating: 1290, rapidFireRating: 1230, globalRank: 1300, percentile: 45 }, 150),
  mkUser('meera_nair', 'Meera', 'Nair', { college: 'CUSAT', branch: 'CSE', graduationYear: 2028, bio: 'Total beginner, loving it. Python for now.', location: 'Kochi, India' },
    { gameRating: 1230, contestRating: 1250, rapidFireRating: 1215, globalRank: 1700, percentile: 40 }, 95),
];

// Generation parameters per user key.
//  skill   share of the demo problems the user has solved (0..1)
//  act     how often the user is active (0..1)
//  since   days of history on the platform (<= 178)
//  langs   preferred submission languages (first is favourite)
//  contests / games / rf   how many contests / 1v1 games / rapid fire games to generate
//  streak  current streak in days (consecutive days with an accepted submission up to today)
//  must    titles that must be solved (solved last)
const GEN = {
  aakash:      { skill: 0.75, act: 0.80, since: 175, langs: ['cpp', 'python'], contests: 7, games: 22, rf: 12, streak: 14 },
  priya:       { skill: 0.60, act: 0.65, since: 170, langs: ['python', 'cpp'], contests: 6, games: 14, rf: 10, streak: 6 },
  rahul:       { skill: 0.40, act: 0.45, since: 150, langs: ['cpp', 'c'], contests: 4, games: 8, rf: 6, streak: 2 },
  sneha:       { skill: 0.25, act: 0.35, since: 120, langs: ['java', 'python'], contests: 2, games: 3, rf: 3, streak: 1 },
  ananya_gm:   { skill: 1.00, act: 0.90, since: 178, langs: ['cpp', 'python'], contests: 8, games: 30, rf: 16, streak: 33 },
  oleg_algo:   { skill: 0.98, act: 0.85, since: 178, langs: ['cpp'], contests: 8, games: 28, rf: 12, streak: 17 },
  vikram_cp:   { skill: 0.98, act: 0.90, since: 178, langs: ['cpp', 'python'], contests: 8, games: 26, rf: 14, streak: 21 },
  chen_wei:    { skill: 0.90, act: 0.80, since: 170, langs: ['cpp', 'python'], contests: 7, games: 18, rf: 11, streak: 7 },
  kenji_dev:   { skill: 0.90, act: 0.75, since: 170, langs: ['python', 'cpp'], contests: 7, games: 20, rf: 10, streak: 9 },
  alex_kim:    { skill: 0.80, act: 0.80, since: 150, langs: ['cpp', 'python'], contests: 6, games: 14, rf: 9, streak: 5 },
  maria_codes: { skill: 0.80, act: 0.70, since: 165, langs: ['python', 'java'], contests: 6, games: 15, rf: 8, streak: 11 },
  fatima_dsa:  { skill: 0.70, act: 0.65, since: 150, langs: ['python', 'java'], contests: 6, games: 14, rf: 14, streak: 5 },
  zara_stack:  { skill: 0.75, act: 0.70, since: 150, langs: ['python', 'cpp'], contests: 6, games: 16, rf: 9, streak: 6 },
  arjun_r:     { skill: 0.65, act: 0.60, since: 140, langs: ['cpp', 'java'], contests: 5, games: 12, rf: 6, streak: 4 },
  rohan_dp:    { skill: 0.70, act: 0.65, since: 145, langs: ['cpp'], contests: 5, games: 11, rf: 6, streak: 12 },
  neha_bytes:  { skill: 0.55, act: 0.60, since: 130, langs: ['java', 'python'], contests: 5, games: 9, rf: 7, streak: 8 },
  sofia_hacks: { skill: 0.55, act: 0.55, since: 120, langs: ['python', 'java'], contests: 4, games: 8, rf: 5, streak: 0 },
  ishaan_k:    { skill: 0.45, act: 0.50, since: 110, langs: ['cpp'], contests: 3, games: 6, rf: 5, streak: 0 },
  karthik_s:   { skill: 0.55, act: 0.50, since: 110, langs: ['java', 'cpp'], contests: 4, games: 7, rf: 5, streak: 3, must: ['Edit Distance'] },
  liam_codes:  { skill: 0.45, act: 0.45, since: 100, langs: ['cpp', 'python'], contests: 4, games: 5, rf: 4, streak: 3 },
  tanvi_ml:    { skill: 0.30, act: 0.45, since: 90, langs: ['python'], contests: 2, games: 3, rf: 3, streak: 2 },
  dev_patel:   { skill: 0.20, act: 0.40, since: 70, langs: ['python', 'c'], contests: 1, games: 2, rf: 2, streak: 3 },
  meera_nair:  { skill: 0.25, act: 0.55, since: 35, langs: ['python'], contests: 1, games: 1, rf: 2, streak: 9 },
};

export const USERS = [...BASE_USERS, ...EXTRA_USERS, ...USERS_MORE];
Object.assign(GEN, GEN_MORE);

// ---------------------------------------------------------------------------
// PROBLEMS  (programs read stdin and print to stdout - this is what /run and
// /submit send to Judge0: the complete source code + testCase.input as stdin)
// Each template uses %%BODY%% where the user's function body goes.
// ---------------------------------------------------------------------------

const BASE_PROBLEMS = [
  // ------------------------------------------------------------------ 1
  P({
    serialNumber: 9001, title: 'Two Sum', difficulty: 'Easy',
    tags: ['Array', 'Hash Table'], companies: ['Google', 'Amazon', 'Microsoft', 'Adobe'],
    description:
`Given an array of integers \`nums\` and an integer \`target\`, return the indices of the two numbers such that they add up to \`target\`.

You may assume that each input has **exactly one solution**, and you may not use the same element twice.

**Input format**
- Line 1: integer n (the size of the array)
- Line 2: n space-separated integers
- Line 3: the integer target

**Output format**
Print the two indices in increasing order, separated by a space.`,
    constraints: `2 <= n <= 10^5\n-10^9 <= nums[i] <= 10^9\n-10^9 <= target <= 10^9\nExactly one valid answer exists.`,
    examples: [
      { input: '4\n2 7 11 15\n9', output: '0 1', explanation: 'nums[0] + nums[1] = 2 + 7 = 9.' },
      { input: '3\n3 2 4\n6', output: '1 2', explanation: 'nums[1] + nums[2] = 2 + 4 = 6.' },
      { input: '2\n3 3\n6', output: '0 1', explanation: 'Duplicates are allowed as long as the indices differ.' },
    ],
    tests: [
      ['4\n2 7 11 15\n9', '0 1', true], ['3\n3 2 4\n6', '1 2', true],
      ['2\n3 3\n6', '0 1', false], ['5\n-1 -2 -3 -4 -5\n-8', '2 4', false], ['6\n1 5 9 14 20 31\n34', '3 4', false],
    ],
    editorial: `## Two Sum\n\n**Brute force** - try every pair: O(n^2) time, O(1) space. Too slow for n = 10^5.\n\n**Hash map (optimal)** - scan once, and for each x look up (target - x) among the values seen so far. Store value -> index as you go.\n\nTime O(n), space O(n).\n\nPitfall: insert the current element *after* checking, so you never reuse the same index.`,
    cpp: {
      code:
`#include <bits/stdc++.h>
using namespace std;

vector<int> twoSum(vector<int>& nums, int target) {
%%BODY%%
}

int main() {
    int n;
    cin >> n;
    vector<int> nums(n);
    for (auto &x : nums) cin >> x;
    int target;
    cin >> target;
    vector<int> r = twoSum(nums, target);
    sort(r.begin(), r.end());
    cout << r[0] << " " << r[1] << endl;
    return 0;
}
`,
      stub: `    // Write your code here\n    return {-1, -1};`,
      sol:
`    unordered_map<int, int> seen;
    for (int i = 0; i < (int)nums.size(); i++) {
        auto it = seen.find(target - nums[i]);
        if (it != seen.end()) return {it->second, i};
        seen[nums[i]] = i;
    }
    return {-1, -1};`,
      sig: 'vector<int> twoSum(vector<int>& nums, int target)',
    },
    python: {
      code:
`import sys

def two_sum(nums, target):
%%BODY%%

def main():
    data = sys.stdin.read().split()
    n = int(data[0])
    nums = list(map(int, data[1:1 + n]))
    target = int(data[1 + n])
    r = sorted(two_sum(nums, target))
    print(r[0], r[1])

main()
`,
      stub: `    # Write your code here\n    return [-1, -1]`,
      sol:
`    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
    return [-1, -1]`,
      sig: 'def two_sum(nums, target)',
    },
    java: {
      code:
`import java.util.*;

public class Main {
    static int[] twoSum(int[] nums, int target) {
%%BODY%%
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        int target = sc.nextInt();
        int[] r = twoSum(nums, target);
        Arrays.sort(r);
        System.out.println(r[0] + " " + r[1]);
    }
}
`,
      stub: `        // Write your code here\n        return new int[]{-1, -1};`,
      sig: 'static int[] twoSum(int[] nums, int target)',
    },
    c: {
      code:
`#include <stdio.h>
#include <stdlib.h>

/* Store the two indices in out[0] and out[1]. */
void twoSum(int* nums, int n, int target, int* out) {
%%BODY%%
}

int main() {
    int n;
    scanf("%d", &n);
    int* nums = (int*)malloc(n * sizeof(int));
    for (int i = 0; i < n; i++) scanf("%d", &nums[i]);
    int target;
    scanf("%d", &target);
    int out[2] = {-1, -1};
    twoSum(nums, n, target, out);
    if (out[0] > out[1]) { int t = out[0]; out[0] = out[1]; out[1] = t; }
    printf("%d %d\\n", out[0], out[1]);
    free(nums);
    return 0;
}
`,
      stub: `    /* Write your code here */`,
      sig: 'void twoSum(int* nums, int n, int target, int* out)',
    },
  }),
  // ------------------------------------------------------------------ 2
  P({
    serialNumber: 9002, title: 'Valid Parentheses', difficulty: 'Easy',
    tags: ['String', 'Stack'], companies: ['Amazon', 'Meta', 'Bloomberg', 'Microsoft'],
    description:
`Given a string \`s\` containing just the characters \`(\`, \`)\`, \`{\`, \`}\`, \`[\` and \`]\`, determine if the input string is valid.

A string is valid if:
1. Open brackets are closed by the same type of bracket.
2. Open brackets are closed in the correct order.
3. Every close bracket has a corresponding open bracket of the same type.

**Input format**: a single line containing the string s (no spaces).

**Output format**: print \`true\` if the string is valid, otherwise \`false\`.`,
    constraints: `1 <= s.length <= 10^5\ns consists only of the characters '()[]{}'.`,
    examples: [
      { input: '()[]{}', output: 'true', explanation: 'Every bracket is closed by its own type in order.' },
      { input: '(]', output: 'false', explanation: 'A "(" cannot be closed by "]".' },
      { input: '([)]', output: 'false', explanation: 'Brackets close in the wrong order.' },
    ],
    tests: [
      ['()[]{}', 'true', true], ['(]', 'false', true],
      ['([)]', 'false', false], ['{[]}', 'true', false], ['(((', 'false', false], [')', 'false', false],
    ],
    editorial: `## Valid Parentheses\n\nUse a **stack**. Push every opening bracket; on a closing bracket the stack must be non-empty and its top must be the matching opener, otherwise the string is invalid. At the end the stack must be empty.\n\nTime O(n), space O(n).\n\nEdge cases: a lone closing bracket (empty stack), and leftover opening brackets at the end.`,
    cpp: {
      code:
`#include <bits/stdc++.h>
using namespace std;

bool isValid(string s) {
%%BODY%%
}

int main() {
    string s;
    cin >> s;
    cout << (isValid(s) ? "true" : "false") << endl;
    return 0;
}
`,
      stub: `    // Write your code here\n    return false;`,
      sol:
`    stack<char> st;
    for (char c : s) {
        if (c == '(' || c == '{' || c == '[') {
            st.push(c);
        } else {
            if (st.empty()) return false;
            char t = st.top();
            st.pop();
            if ((c == ')' && t != '(') || (c == '}' && t != '{') || (c == ']' && t != '[')) return false;
        }
    }
    return st.empty();`,
      sig: 'bool isValid(string s)',
    },
    python: {
      code:
`import sys

def is_valid(s):
%%BODY%%

def main():
    s = sys.stdin.readline().strip()
    print("true" if is_valid(s) else "false")

main()
`,
      stub: `    # Write your code here\n    return False`,
      sol:
`    pairs = {')': '(', '}': '{', ']': '['}
    stack = []
    for c in s:
        if c in pairs:
            if not stack or stack.pop() != pairs[c]:
                return False
        else:
            stack.append(c)
    return not stack`,
      sig: 'def is_valid(s)',
    },
    java: {
      code:
`import java.util.*;

public class Main {
    static boolean isValid(String s) {
%%BODY%%
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.next();
        System.out.println(isValid(s) ? "true" : "false");
    }
}
`,
      stub: `        // Write your code here\n        return false;`,
      sig: 'static boolean isValid(String s)',
    },
    c: {
      code:
`#include <stdio.h>
#include <string.h>

/* Return 1 if s is valid, 0 otherwise. */
int isValid(const char* s) {
%%BODY%%
}

static char buf[100005];

int main() {
    scanf("%100000s", buf);
    printf("%s\\n", isValid(buf) ? "true" : "false");
    return 0;
}
`,
      stub: `    /* Write your code here */\n    return 0;`,
      sig: 'int isValid(const char* s)',
    },
  }),
  // ------------------------------------------------------------------ 3
  P({
    serialNumber: 9003, title: 'Best Time to Buy and Sell Stock', difficulty: 'Easy',
    tags: ['Array', 'Dynamic Programming'], companies: ['Amazon', 'Meta', 'Goldman Sachs', 'Uber'],
    description:
`You are given an array \`prices\` where \`prices[i]\` is the price of a given stock on the i-th day.

You want to maximize your profit by choosing a **single day** to buy one stock and a **different day in the future** to sell it.

Return the maximum profit you can achieve. If you cannot achieve any profit, return \`0\`.

**Input format**
- Line 1: integer n
- Line 2: n space-separated integers (prices)

**Output format**: a single integer, the maximum profit.`,
    constraints: `1 <= n <= 10^5\n0 <= prices[i] <= 10^4`,
    examples: [
      { input: '6\n7 1 5 3 6 4', output: '5', explanation: 'Buy on day 2 (price 1) and sell on day 5 (price 6): profit 6 - 1 = 5.' },
      { input: '5\n7 6 4 3 1', output: '0', explanation: 'Prices only fall, so no transaction is made.' },
    ],
    tests: [
      ['6\n7 1 5 3 6 4', '5', true], ['5\n7 6 4 3 1', '0', true],
      ['1\n5', '0', false], ['2\n1 2', '1', false], ['7\n2 4 1 7 3 9 0', '8', false],
    ],
    editorial: `## Best Time to Buy and Sell Stock\n\n**Brute force**: try every (buy, sell) pair - O(n^2).\n\n**One pass**: keep the minimum price seen so far; at each day the best profit selling today is price - minSoFar. Track the maximum.\n\nTime O(n), space O(1).`,
    cpp: {
      code:
`#include <bits/stdc++.h>
using namespace std;

int maxProfit(vector<int>& prices) {
%%BODY%%
}

int main() {
    int n;
    cin >> n;
    vector<int> prices(n);
    for (auto &x : prices) cin >> x;
    cout << maxProfit(prices) << endl;
    return 0;
}
`,
      stub: `    // Write your code here\n    return 0;`,
      sol:
`    int minPrice = INT_MAX, best = 0;
    for (int p : prices) {
        minPrice = min(minPrice, p);
        best = max(best, p - minPrice);
    }
    return best;`,
      sig: 'int maxProfit(vector<int>& prices)',
    },
    python: {
      code:
`import sys

def max_profit(prices):
%%BODY%%

def main():
    data = sys.stdin.read().split()
    n = int(data[0])
    prices = list(map(int, data[1:1 + n]))
    print(max_profit(prices))

main()
`,
      stub: `    # Write your code here\n    return 0`,
      sol:
`    min_price = float('inf')
    best = 0
    for p in prices:
        min_price = min(min_price, p)
        best = max(best, p - min_price)
    return best`,
      sig: 'def max_profit(prices)',
    },
    java: {
      code:
`import java.util.*;

public class Main {
    static int maxProfit(int[] prices) {
%%BODY%%
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] prices = new int[n];
        for (int i = 0; i < n; i++) prices[i] = sc.nextInt();
        System.out.println(maxProfit(prices));
    }
}
`,
      stub: `        // Write your code here\n        return 0;`,
      sig: 'static int maxProfit(int[] prices)',
    },
    c: {
      code:
`#include <stdio.h>
#include <stdlib.h>

int maxProfit(int* prices, int n) {
%%BODY%%
}

int main() {
    int n;
    scanf("%d", &n);
    int* prices = (int*)malloc(n * sizeof(int));
    for (int i = 0; i < n; i++) scanf("%d", &prices[i]);
    printf("%d\\n", maxProfit(prices, n));
    free(prices);
    return 0;
}
`,
      stub: `    /* Write your code here */\n    return 0;`,
      sig: 'int maxProfit(int* prices, int n)',
    },
  }),
  // ------------------------------------------------------------------ 4
  P({
    serialNumber: 9004, title: 'Longest Substring Without Repeating Characters', difficulty: 'Medium',
    tags: ['String', 'Sliding Window', 'Hash Table', 'Two Pointers'], companies: ['Amazon', 'Google', 'Microsoft', 'Bloomberg', 'Netflix'],
    description:
`Given a string \`s\`, find the length of the **longest substring** without repeating characters.

**Input format**: a single line containing the string s (letters, digits, symbols and spaces).

**Output format**: a single integer, the length of the longest substring without repeating characters.`,
    constraints: `0 <= s.length <= 5 * 10^4\ns consists of English letters, digits, symbols and spaces.`,
    examples: [
      { input: 'abcabcbb', output: '3', explanation: 'The answer is "abc", with length 3.' },
      { input: 'bbbbb', output: '1', explanation: 'The answer is "b", with length 1.' },
      { input: 'pwwkew', output: '3', explanation: 'The answer is "wke". Note that "pwke" is a subsequence, not a substring.' },
    ],
    tests: [
      ['abcabcbb', '3', true], ['bbbbb', '1', true],
      ['pwwkew', '3', false], [' ', '1', false], ['abba', '2', false], ['dvdf', '3', false],
    ],
    editorial: `## Longest Substring Without Repeating Characters\n\n**Brute force**: check every substring for duplicates - O(n^3), or O(n^2) with early exit.\n\n**Sliding window (optimal)**: keep a window [left, right] with all-distinct characters and a map char -> last index. When s[right] was seen at index >= left, move left to lastIndex + 1. Track the max window size.\n\nTime O(n), space O(alphabet).\n\nWatch out for "abba": only move left forward, never backward.`,
    cpp: {
      code:
`#include <bits/stdc++.h>
using namespace std;

int lengthOfLongestSubstring(string s) {
%%BODY%%
}

int main() {
    string s;
    getline(cin, s);
    if (!s.empty() && s.back() == '\\r') s.pop_back();
    cout << lengthOfLongestSubstring(s) << endl;
    return 0;
}
`,
      stub: `    // Write your code here\n    return 0;`,
      sol:
`    vector<int> last(256, -1);
    int best = 0, left = 0;
    for (int right = 0; right < (int)s.size(); right++) {
        unsigned char c = s[right];
        if (last[c] >= left) left = last[c] + 1;
        last[c] = right;
        best = max(best, right - left + 1);
    }
    return best;`,
      sig: 'int lengthOfLongestSubstring(string s)',
    },
    python: {
      code:
`import sys

def length_of_longest_substring(s):
%%BODY%%

def main():
    s = sys.stdin.readline().rstrip('\\r\\n')
    print(length_of_longest_substring(s))

main()
`,
      stub: `    # Write your code here\n    return 0`,
      sol:
`    last = {}
    best = left = 0
    for right, c in enumerate(s):
        if c in last and last[c] >= left:
            left = last[c] + 1
        last[c] = right
        best = max(best, right - left + 1)
    return best`,
      sig: 'def length_of_longest_substring(s)',
    },
    java: {
      code:
`import java.util.*;
import java.io.*;

public class Main {
    static int lengthOfLongestSubstring(String s) {
%%BODY%%
    }

    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String s = br.readLine();
        if (s == null) s = "";
        System.out.println(lengthOfLongestSubstring(s));
    }
}
`,
      stub: `        // Write your code here\n        return 0;`,
      sig: 'static int lengthOfLongestSubstring(String s)',
    },
    c: {
      code:
`#include <stdio.h>
#include <string.h>

int lengthOfLongestSubstring(const char* s) {
%%BODY%%
}

static char buf[50010];

int main() {
    if (!fgets(buf, sizeof(buf), stdin)) buf[0] = '\\0';
    size_t len = strlen(buf);
    while (len > 0 && (buf[len - 1] == '\\n' || buf[len - 1] == '\\r')) buf[--len] = '\\0';
    printf("%d\\n", lengthOfLongestSubstring(buf));
    return 0;
}
`,
      stub: `    /* Write your code here */\n    return 0;`,
      sig: 'int lengthOfLongestSubstring(const char* s)',
    },
  }),
  // ------------------------------------------------------------------ 5
  P({
    serialNumber: 9005, title: 'Merge Intervals', difficulty: 'Medium',
    tags: ['Array', 'Sorting'], companies: ['Google', 'Meta', 'Amazon', 'Microsoft', 'Uber', 'Netflix'],
    description:
`Given an array of \`intervals\` where \`intervals[i] = [start_i, end_i]\`, merge all overlapping intervals and return an array of the non-overlapping intervals that cover all the intervals in the input.

Intervals that merely touch (for example [1,4] and [4,5]) are considered overlapping.

**Input format**
- Line 1: integer n (number of intervals)
- Next n lines: two integers start and end

**Output format**: the merged intervals sorted by start, one per line as "start end".`,
    constraints: `1 <= n <= 10^5\n0 <= start_i <= end_i <= 10^6`,
    examples: [
      { input: '4\n1 3\n2 6\n8 10\n15 18', output: '1 6\n8 10\n15 18', explanation: '[1,3] and [2,6] overlap, so they merge into [1,6].' },
      { input: '2\n1 4\n4 5', output: '1 5', explanation: 'Intervals [1,4] and [4,5] touch at 4, so they are merged.' },
    ],
    tests: [
      ['4\n1 3\n2 6\n8 10\n15 18', '1 6\n8 10\n15 18', true], ['2\n1 4\n4 5', '1 5', true],
      ['1\n5 7', '5 7', false], ['3\n8 10\n1 3\n2 6', '1 6\n8 10', false], ['4\n1 10\n2 3\n4 5\n6 7', '1 10', false],
    ],
    editorial: `## Merge Intervals\n\n**Sort by start**, then sweep: if the current interval starts at or before the end of the last merged interval, extend that end to max(end, current end); otherwise start a new merged interval.\n\nTime O(n log n) for the sort, space O(n) for the output.\n\nEdge cases: fully nested intervals ([1,10] contains [2,3]), unsorted input, and touching endpoints.`,
    cpp: {
      code:
`#include <bits/stdc++.h>
using namespace std;

vector<vector<int>> mergeIntervals(vector<vector<int>>& intervals) {
%%BODY%%
}

int main() {
    int n;
    cin >> n;
    vector<vector<int>> intervals(n, vector<int>(2));
    for (int i = 0; i < n; i++) cin >> intervals[i][0] >> intervals[i][1];
    vector<vector<int>> res = mergeIntervals(intervals);
    for (auto &v : res) cout << v[0] << " " << v[1] << "\\n";
    return 0;
}
`,
      stub: `    // Write your code here\n    return {};`,
      sol:
`    sort(intervals.begin(), intervals.end());
    vector<vector<int>> merged;
    for (auto &cur : intervals) {
        if (merged.empty() || merged.back()[1] < cur[0]) {
            merged.push_back(cur);
        } else {
            merged.back()[1] = max(merged.back()[1], cur[1]);
        }
    }
    return merged;`,
      sig: 'vector<vector<int>> mergeIntervals(vector<vector<int>>& intervals)',
    },
    python: {
      code:
`import sys

def merge_intervals(intervals):
%%BODY%%

def main():
    data = sys.stdin.read().split()
    n = int(data[0])
    intervals = [[int(data[1 + 2 * i]), int(data[2 + 2 * i])] for i in range(n)]
    for a, b in merge_intervals(intervals):
        print(a, b)

main()
`,
      stub: `    # Write your code here\n    return []`,
      sol:
`    intervals.sort(key=lambda x: x[0])
    merged = []
    for start, end in intervals:
        if merged and start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged`,
      sig: 'def merge_intervals(intervals)',
    },
    java: {
      code:
`import java.util.*;

public class Main {
    static int[][] mergeIntervals(int[][] intervals) {
%%BODY%%
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[][] intervals = new int[n][2];
        for (int i = 0; i < n; i++) {
            intervals[i][0] = sc.nextInt();
            intervals[i][1] = sc.nextInt();
        }
        StringBuilder sb = new StringBuilder();
        for (int[] r : mergeIntervals(intervals)) sb.append(r[0]).append(" ").append(r[1]).append("\\n");
        System.out.print(sb);
    }
}
`,
      stub: `        // Write your code here\n        return new int[0][0];`,
      sig: 'static int[][] mergeIntervals(int[][] intervals)',
    },
    c: {
      code:
`#include <stdio.h>
#include <stdlib.h>

/* Write the merged intervals into result and return how many there are. */
int mergeIntervals(int intervals[][2], int n, int result[][2]) {
%%BODY%%
}

int main() {
    int n;
    scanf("%d", &n);
    int (*intervals)[2] = malloc(n * sizeof(*intervals));
    int (*result)[2] = malloc(n * sizeof(*result));
    for (int i = 0; i < n; i++) scanf("%d %d", &intervals[i][0], &intervals[i][1]);
    int m = mergeIntervals(intervals, n, result);
    for (int i = 0; i < m; i++) printf("%d %d\\n", result[i][0], result[i][1]);
    free(intervals);
    free(result);
    return 0;
}
`,
      stub: `    /* Write your code here */\n    return 0;`,
      sig: 'int mergeIntervals(int intervals[][2], int n, int result[][2])',
    },
  }),
  // ------------------------------------------------------------------ 6
  P({
    serialNumber: 9006, title: 'Coin Change', difficulty: 'Medium',
    tags: ['Dynamic Programming', 'Array', 'Breadth-First Search'], companies: ['Amazon', 'Google', 'Microsoft', 'Apple', 'Netflix'],
    description:
`You are given an integer array \`coins\` representing coins of different denominations and an integer \`amount\` representing a total amount of money.

Return the **fewest number of coins** needed to make up that amount. If that amount cannot be made up by any combination of the coins, return \`-1\`. You have an infinite number of each kind of coin.

**Input format**
- Line 1: two integers n and amount
- Line 2: n space-separated integers (coin denominations)

**Output format**: a single integer.`,
    constraints: `1 <= n <= 12\n1 <= coins[i] <= 2^31 - 1\n0 <= amount <= 10^4`,
    examples: [
      { input: '3 11\n1 2 5', output: '3', explanation: '11 = 5 + 5 + 1.' },
      { input: '1 3\n2', output: '-1', explanation: 'The amount 3 cannot be formed using only coins of value 2.' },
      { input: '1 0\n1', output: '0', explanation: 'Zero coins are needed to make amount 0.' },
    ],
    tests: [
      ['3 11\n1 2 5', '3', true], ['1 3\n2', '-1', true],
      ['1 0\n1', '0', false], ['3 6249\n186 419 83', '38', false], ['2 10000\n7 13', '772', false],
    ],
    editorial: `## Coin Change\n\n**Greedy fails**: with coins {1, 3, 4} and amount 6, greedy picks 4+1+1 (3 coins) but 3+3 uses 2.\n\n**Bottom-up DP**: dp[a] = minimum coins for amount a; dp[0] = 0 and dp[a] = 1 + min(dp[a - c]) over coins c <= a. Use "infinity" for unreachable states and return -1 if dp[amount] is still infinity.\n\nTime O(amount * n), space O(amount).\n\nBeware of integer overflow when using INT_MAX as infinity: use amount + 1 instead.`,
    cpp: {
      code:
`#include <bits/stdc++.h>
using namespace std;

int coinChange(vector<int>& coins, int amount) {
%%BODY%%
}

int main() {
    int n, amount;
    cin >> n >> amount;
    vector<int> coins(n);
    for (auto &c : coins) cin >> c;
    cout << coinChange(coins, amount) << endl;
    return 0;
}
`,
      stub: `    // Write your code here\n    return -1;`,
      sol:
`    vector<long long> dp(amount + 1, (long long)amount + 1);
    dp[0] = 0;
    for (int a = 1; a <= amount; a++) {
        for (int c : coins) {
            if (c <= a) dp[a] = min(dp[a], dp[a - c] + 1);
        }
    }
    return dp[amount] > amount ? -1 : (int)dp[amount];`,
      sig: 'int coinChange(vector<int>& coins, int amount)',
    },
    python: {
      code:
`import sys

def coin_change(coins, amount):
%%BODY%%

def main():
    data = sys.stdin.read().split()
    n, amount = int(data[0]), int(data[1])
    coins = list(map(int, data[2:2 + n]))
    print(coin_change(coins, amount))

main()
`,
      stub: `    # Write your code here\n    return -1`,
      sol:
`    INF = amount + 1
    dp = [INF] * (amount + 1)
    dp[0] = 0
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a:
                dp[a] = min(dp[a], dp[a - c] + 1)
    return -1 if dp[amount] >= INF else dp[amount]`,
      sig: 'def coin_change(coins, amount)',
    },
    java: {
      code:
`import java.util.*;

public class Main {
    static int coinChange(int[] coins, int amount) {
%%BODY%%
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int amount = sc.nextInt();
        int[] coins = new int[n];
        for (int i = 0; i < n; i++) coins[i] = sc.nextInt();
        System.out.println(coinChange(coins, amount));
    }
}
`,
      stub: `        // Write your code here\n        return -1;`,
      sig: 'static int coinChange(int[] coins, int amount)',
    },
    c: {
      code:
`#include <stdio.h>
#include <stdlib.h>

int coinChange(int* coins, int n, int amount) {
%%BODY%%
}

int main() {
    int n, amount;
    scanf("%d %d", &n, &amount);
    int* coins = (int*)malloc(n * sizeof(int));
    for (int i = 0; i < n; i++) scanf("%d", &coins[i]);
    printf("%d\\n", coinChange(coins, n, amount));
    free(coins);
    return 0;
}
`,
      stub: `    /* Write your code here */\n    return -1;`,
      sig: 'int coinChange(int* coins, int n, int amount)',
    },
  }),
  // ------------------------------------------------------------------ 7
  P({
    serialNumber: 9007, title: 'Number of Islands', difficulty: 'Medium',
    tags: ['Graph', 'Depth-First Search', 'Breadth-First Search', 'Matrix', 'Union Find'], companies: ['Amazon', 'Microsoft', 'Meta', 'Google'],
    description:
`Given an m x n 2D binary grid \`grid\` which represents a map of '1's (land) and '0's (water), return the number of islands.

An island is surrounded by water and is formed by connecting adjacent lands **horizontally or vertically**. You may assume all four edges of the grid are surrounded by water.

**Input format**
- Line 1: two integers m and n
- Next m lines: a string of n characters ('0' or '1'), no spaces

**Output format**: a single integer, the number of islands.`,
    constraints: `1 <= m, n <= 300\ngrid[i][j] is '0' or '1'.\nAt most 9 * 10^4 cells in total.`,
    examples: [
      { input: '4 5\n11110\n11010\n11000\n00000', output: '1', explanation: 'All the land cells are connected.' },
      { input: '4 5\n11000\n11000\n00100\n00011', output: '3', explanation: 'Three separate groups of land.' },
    ],
    tests: [
      ['4 5\n11110\n11010\n11000\n00000', '1', true], ['4 5\n11000\n11000\n00100\n00011', '3', true],
      ['1 1\n0', '0', false], ['1 1\n1', '1', false], ['3 3\n101\n010\n101', '5', false],
    ],
    editorial: `## Number of Islands\n\nScan every cell; when you find an unvisited '1', count a new island and flood-fill (DFS or BFS) all connected land, marking it visited.\n\nTime O(m * n), space O(m * n) worst case for the recursion stack / queue.\n\nTips: diagonals do NOT connect cells. For big grids prefer an iterative BFS or an explicit stack to avoid recursion-depth limits (especially in Python). Union-Find is another valid approach.`,
    cpp: {
      code:
`#include <bits/stdc++.h>
using namespace std;

int numIslands(vector<string>& grid) {
%%BODY%%
}

int main() {
    int m, n;
    cin >> m >> n;
    vector<string> grid(m);
    for (auto &row : grid) cin >> row;
    cout << numIslands(grid) << endl;
    return 0;
}
`,
      stub: `    // Write your code here\n    return 0;`,
      sol:
`    int m = grid.size(), n = grid[0].size(), count = 0;
    int dr[4] = {1, -1, 0, 0}, dc[4] = {0, 0, 1, -1};
    for (int i = 0; i < m; i++) {
        for (int j = 0; j < n; j++) {
            if (grid[i][j] != '1') continue;
            count++;
            queue<pair<int, int>> q;
            q.push({i, j});
            grid[i][j] = '0';
            while (!q.empty()) {
                auto [r, c] = q.front();
                q.pop();
                for (int d = 0; d < 4; d++) {
                    int nr = r + dr[d], nc = c + dc[d];
                    if (nr >= 0 && nr < m && nc >= 0 && nc < n && grid[nr][nc] == '1') {
                        grid[nr][nc] = '0';
                        q.push({nr, nc});
                    }
                }
            }
        }
    }
    return count;`,
      sig: 'int numIslands(vector<string>& grid)',
    },
    python: {
      code:
`import sys
from collections import deque

def num_islands(grid):
%%BODY%%

def main():
    data = sys.stdin.read().split()
    m, n = int(data[0]), int(data[1])
    grid = [list(data[2 + i]) for i in range(m)]
    print(num_islands(grid))

main()
`,
      stub: `    # Write your code here\n    return 0`,
      sol:
`    m, n = len(grid), len(grid[0])
    count = 0
    for i in range(m):
        for j in range(n):
            if grid[i][j] != '1':
                continue
            count += 1
            grid[i][j] = '0'
            q = deque([(i, j)])
            while q:
                r, c = q.popleft()
                for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nr, nc = r + dr, c + dc
                    if 0 <= nr < m and 0 <= nc < n and grid[nr][nc] == '1':
                        grid[nr][nc] = '0'
                        q.append((nr, nc))
    return count`,
      sig: 'def num_islands(grid)',
    },
    java: {
      code:
`import java.util.*;

public class Main {
    static int numIslands(char[][] grid) {
%%BODY%%
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int m = sc.nextInt();
        int n = sc.nextInt();
        char[][] grid = new char[m][];
        for (int i = 0; i < m; i++) grid[i] = sc.next().toCharArray();
        System.out.println(numIslands(grid));
    }
}
`,
      stub: `        // Write your code here\n        return 0;`,
      sig: 'static int numIslands(char[][] grid)',
    },
    c: {
      code:
`#include <stdio.h>
#include <stdlib.h>

int numIslands(char** grid, int m, int n) {
%%BODY%%
}

int main() {
    int m, n;
    scanf("%d %d", &m, &n);
    char** grid = (char**)malloc(m * sizeof(char*));
    for (int i = 0; i < m; i++) {
        grid[i] = (char*)malloc(n + 2);
        scanf("%s", grid[i]);
    }
    printf("%d\\n", numIslands(grid, m, n));
    for (int i = 0; i < m; i++) free(grid[i]);
    free(grid);
    return 0;
}
`,
      stub: `    /* Write your code here */\n    return 0;`,
      sig: 'int numIslands(char** grid, int m, int n)',
    },
  }),
  // ------------------------------------------------------------------ 8
  P({
    serialNumber: 9008, title: 'Trapping Rain Water', difficulty: 'Hard',
    tags: ['Array', 'Two Pointers', 'Dynamic Programming', 'Stack'], companies: ['Amazon', 'Google', 'Goldman Sachs', 'Meta', 'Microsoft'],
    description:
`Given \`n\` non-negative integers representing an elevation map where the width of each bar is 1, compute how much water it can trap after raining.

**Input format**
- Line 1: integer n
- Line 2: n space-separated non-negative integers (bar heights)

**Output format**: a single integer, the total units of trapped water.`,
    constraints: `1 <= n <= 2 * 10^5\n0 <= height[i] <= 10^5`,
    examples: [
      { input: '12\n0 1 0 2 1 0 1 3 2 1 2 1', output: '6', explanation: 'Six units of rain water are trapped between the bars.' },
      { input: '6\n4 2 0 3 2 5', output: '9', explanation: 'Water fills the valleys up to the shorter of the two surrounding walls.' },
    ],
    tests: [
      ['12\n0 1 0 2 1 0 1 3 2 1 2 1', '6', true], ['6\n4 2 0 3 2 5', '9', true],
      ['1\n5', '0', false], ['3\n3 0 3', '3', false], ['5\n1 2 3 4 5', '0', false], ['5\n5 4 3 2 1', '0', false],
    ],
    editorial: `## Trapping Rain Water\n\nWater above bar i = min(maxLeft[i], maxRight[i]) - height[i].\n\n**Prefix/suffix arrays**: precompute maxLeft and maxRight - O(n) time, O(n) space.\n\n**Two pointers (optimal space)**: move the pointer whose current max is smaller; that side's water level is already determined. O(n) time, O(1) space.\n\n**Monotonic stack** also works, computing water layer by layer.\n\nUse 64-bit sums if you generalize beyond the constraints.`,
    cpp: {
      code:
`#include <bits/stdc++.h>
using namespace std;

long long trap(vector<int>& height) {
%%BODY%%
}

int main() {
    int n;
    cin >> n;
    vector<int> height(n);
    for (auto &h : height) cin >> h;
    cout << trap(height) << endl;
    return 0;
}
`,
      stub: `    // Write your code here\n    return 0;`,
      sol:
`    int l = 0, r = (int)height.size() - 1;
    int leftMax = 0, rightMax = 0;
    long long water = 0;
    while (l < r) {
        if (height[l] < height[r]) {
            leftMax = max(leftMax, height[l]);
            water += leftMax - height[l];
            l++;
        } else {
            rightMax = max(rightMax, height[r]);
            water += rightMax - height[r];
            r--;
        }
    }
    return water;`,
      sig: 'long long trap(vector<int>& height)',
    },
    python: {
      code:
`import sys

def trap(height):
%%BODY%%

def main():
    data = sys.stdin.read().split()
    n = int(data[0])
    height = list(map(int, data[1:1 + n]))
    print(trap(height))

main()
`,
      stub: `    # Write your code here\n    return 0`,
      sol:
`    l, r = 0, len(height) - 1
    left_max = right_max = water = 0
    while l < r:
        if height[l] < height[r]:
            left_max = max(left_max, height[l])
            water += left_max - height[l]
            l += 1
        else:
            right_max = max(right_max, height[r])
            water += right_max - height[r]
            r -= 1
    return water`,
      sig: 'def trap(height)',
    },
    java: {
      code:
`import java.util.*;

public class Main {
    static long trap(int[] height) {
%%BODY%%
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] height = new int[n];
        for (int i = 0; i < n; i++) height[i] = sc.nextInt();
        System.out.println(trap(height));
    }
}
`,
      stub: `        // Write your code here\n        return 0;`,
      sig: 'static long trap(int[] height)',
    },
    c: {
      code:
`#include <stdio.h>
#include <stdlib.h>

long long trap(int* height, int n) {
%%BODY%%
}

int main() {
    int n;
    scanf("%d", &n);
    int* height = (int*)malloc(n * sizeof(int));
    for (int i = 0; i < n; i++) scanf("%d", &height[i]);
    printf("%lld\\n", trap(height, n));
    free(height);
    return 0;
}
`,
      stub: `    /* Write your code here */\n    return 0;`,
      sig: 'long long trap(int* height, int n)',
    },
  }),
];

// ---------------------------------------------------------------------------
// MORE PROBLEMS (9009-9020) - same stdin/stdout full-program pattern as above.
// Template helpers keep the four language skeletons consistent.
// ---------------------------------------------------------------------------

const MORE_PROBLEMS = [
  // ------------------------------------------------------------------ 9
  P({
    serialNumber: 9009, title: 'Contains Duplicate', difficulty: 'Easy',
    tags: ['Array', 'Hash Table', 'Sorting'], companies: ['Amazon', 'Apple', 'Microsoft', 'Zoho'],
    description:
`Given an integer array \`nums\`, return \`true\` if any value appears **at least twice** in the array, and return \`false\` if every element is distinct.

**Input format**
- Line 1: integer n (the size of the array)
- Line 2: n space-separated integers

**Output format**: print \`true\` or \`false\`.`,
    constraints: `1 <= n <= 10^5\n-10^9 <= nums[i] <= 10^9`,
    examples: [
      { input: '4\n1 2 3 1', output: 'true', explanation: 'The value 1 appears twice.' },
      { input: '4\n1 2 3 4', output: 'false', explanation: 'All elements are distinct.' },
      { input: '10\n1 1 1 3 3 4 3 2 4 2', output: 'true', explanation: 'Several values repeat.' },
    ],
    editorial: `## Contains Duplicate\n\n**Sort** the array and compare neighbours: O(n log n) time, O(1) extra space if you may modify the input.\n\n**Hash set (optimal in time)** - insert each element; if an insert reports the value was already present, a duplicate exists. O(n) time, O(n) space.\n\nA single element can never be a duplicate, so n = 1 always prints \`false\`.`,
    cpp: {
      code: cppT('bool containsDuplicate(vector<int>& nums)', `${CPP_ARR}\n    cout << (containsDuplicate(nums) ? "true" : "false") << endl;`),
      stub: `    // Write your code here\n    return false;`,
      sol: `    unordered_set<int> seen;\n    for (int x : nums) {\n        if (!seen.insert(x).second) return true;\n    }\n    return false;`,
      sig: 'bool containsDuplicate(vector<int>& nums)',
    },
    python: {
      code: pyT('def contains_duplicate(nums)', `${PY_ARR}\n    print("true" if contains_duplicate(nums) else "false")`),
      stub: `    # Write your code here\n    return False`,
      sol: `    seen = set()\n    for x in nums:\n        if x in seen:\n            return True\n        seen.add(x)\n    return False`,
      sig: 'def contains_duplicate(nums)',
    },
    java: {
      code: javaT('static boolean containsDuplicate(int[] nums)', `${JAVA_ARR}\n        System.out.println(containsDuplicate(nums) ? "true" : "false");`),
      stub: `        // Write your code here\n        return false;`,
      sig: 'static boolean containsDuplicate(int[] nums)',
    },
    c: {
      code: cT(`${C_INC}\n\n/* Return 1 if any value appears at least twice, otherwise 0. */`, 'int containsDuplicate(int* nums, int n)', `${C_ARR}\n    printf("%s\\n", containsDuplicate(nums, n) ? "true" : "false");\n    free(nums);`),
      stub: `    /* Write your code here */\n    return 0;`,
      sig: 'int containsDuplicate(int* nums, int n)',
    },
    tests: [
      ["4\n1 2 3 1","true",true],
      ["4\n1 2 3 4","false",true],
      ["10\n1 1 1 3 3 4 3 2 4 2","true",true],
      ["1\n7","false",false],
      ["3\n5 -5 5","true",false],
      ["5\n1000000000 -1000000000 999999999 -999999999 0","false",false],
      ["41\n-100 -93 -86 -79 -72 -65 -58 -51 -44 -37 -30 -23 -16 -9 -2 5 12 19 26 33 40 47 54 61 68 75 82 89 96 103 110 117 124 131 138 145 152 159 166 173 -100","true",false]
    ],
  }),
  // ------------------------------------------------------------------ 10
  P({
    serialNumber: 9010, title: 'Maximum Subarray', difficulty: 'Medium',
    tags: ['Array', 'Dynamic Programming', 'Divide and Conquer'], companies: ['Amazon', 'Microsoft', 'LinkedIn', 'Flipkart'],
    description:
`Given an integer array \`nums\`, find the **contiguous subarray** (containing at least one element) which has the largest sum and return that sum.

**Input format**
- Line 1: integer n
- Line 2: n space-separated integers

**Output format**: a single integer, the maximum subarray sum.`,
    constraints: `1 <= n <= 10^5\n-10^4 <= nums[i] <= 10^4`,
    examples: [
      { input: '9\n-2 1 -3 4 -1 2 1 -5 4', output: '6', explanation: 'The subarray [4, -1, 2, 1] has the largest sum 6.' },
      { input: '1\n1', output: '1', explanation: 'A single element is a valid subarray.' },
      { input: '5\n5 4 -1 7 8', output: '23', explanation: 'The whole array sums to 23.' },
    ],
    editorial: `## Maximum Subarray\n\n**Brute force**: try every (i, j) pair with a running sum - O(n^2).\n\n**Kadane's algorithm**: let \`cur\` be the best sum of a subarray *ending* at the current index: \`cur = max(x, cur + x)\`. The answer is the maximum \`cur\` seen. O(n) time, O(1) space.\n\nInitialise with the first element (not 0), otherwise an all-negative array wrongly returns 0.\n\nA divide and conquer solution (best of left half, right half, crossing sum) is O(n log n) and a nice follow-up.`,
    cpp: {
      code: cppT('long long maxSubArray(vector<int>& nums)', `${CPP_ARR}\n    cout << maxSubArray(nums) << endl;`),
      stub: `    // Write your code here\n    return 0;`,
      sol: `    long long best = nums[0], cur = nums[0];\n    for (size_t i = 1; i < nums.size(); i++) {\n        cur = max((long long)nums[i], cur + nums[i]);\n        best = max(best, cur);\n    }\n    return best;`,
      sig: 'long long maxSubArray(vector<int>& nums)',
    },
    python: {
      code: pyT('def max_sub_array(nums)', `${PY_ARR}\n    print(max_sub_array(nums))`),
      stub: `    # Write your code here\n    return 0`,
      sol: `    best = cur = nums[0]\n    for x in nums[1:]:\n        cur = max(x, cur + x)\n        best = max(best, cur)\n    return best`,
      sig: 'def max_sub_array(nums)',
    },
    java: {
      code: javaT('static long maxSubArray(int[] nums)', `${JAVA_ARR}\n        System.out.println(maxSubArray(nums));`),
      stub: `        // Write your code here\n        return 0;`,
      sig: 'static long maxSubArray(int[] nums)',
    },
    c: {
      code: cT(C_INC, 'long long maxSubArray(int* nums, int n)', `${C_ARR}\n    printf("%lld\\n", maxSubArray(nums, n));\n    free(nums);`),
      stub: `    /* Write your code here */\n    return 0;`,
      sig: 'long long maxSubArray(int* nums, int n)',
    },
    tests: [
      ["9\n-2 1 -3 4 -1 2 1 -5 4","6",true],
      ["1\n1","1",true],
      ["5\n5 4 -1 7 8","23",true],
      ["4\n-3 -2 -1 -5","-1",false],
      ["1\n-10000","-10000",false],
      ["40\n-48 -49 10 20 51 -38 5 10 16 36 -46 32 57 -42 27 1 -6 56 -5 55 60 23 -4 5 -19 -4 24 -33 -41 44 -16 -50 1 -18 13 56 -49 36 -17 -15","324",false],
      ["60\n9100 937 3345 3139 2468 -6775 8582 5349 -859 4514 -3365 4253 1521 5229 -1145 -5881 -861 3437 420 7454 -2168 8513 4845 -7143 3704 -2997 -2836 5863 5933 -6478 -7621 -1919 7491 4470 717 -5046 -2161 7400 6267 -2564 6648 3845 566 7911 2626 8406 -2322 5665 6506 -8071 2349 2220 -7754 1576 7782 -8159 -4471 5601 4611 -2468","94983",false],
      ["3\n0 0 0","0",false]
    ],
  }),
  // ------------------------------------------------------------------ 11
  P({
    serialNumber: 9011, title: 'Product of Array Except Self', difficulty: 'Medium',
    tags: ['Array', 'Prefix Sum'], companies: ['Amazon', 'Meta', 'Apple', 'Microsoft'],
    description:
`Given an integer array \`nums\`, return an array \`answer\` such that \`answer[i]\` is equal to the product of all the elements of \`nums\` **except** \`nums[i]\`.

You must solve it **without using division** and in O(n) time.

**Input format**
- Line 1: integer n
- Line 2: n space-separated integers

**Output format**: n space-separated integers, the array \`answer\`.`,
    constraints: `2 <= n <= 10^5\n-30 <= nums[i] <= 30\nThe product of any prefix or suffix of nums fits in a 32-bit signed integer.`,
    examples: [
      { input: '4\n1 2 3 4', output: '24 12 8 6', explanation: 'For index 0: 2 * 3 * 4 = 24, and so on.' },
      { input: '5\n-1 1 0 -3 3', output: '0 0 9 0 0', explanation: 'A single zero makes every other answer 0; the zero position gets the product of the rest.' },
    ],
    editorial: `## Product of Array Except Self\n\n**Division trick** (not allowed): total product / nums[i] breaks on zeros.\n\n**Prefix and suffix products**: \`answer[i] = prefix[i-1] * suffix[i+1]\`. Fill \`answer\` with prefix products in a left-to-right pass, then multiply in a running suffix product in a right-to-left pass.\n\nTime O(n), extra space O(1) beyond the output array.\n\nWatch out for zeros: with two or more zeros every entry is 0, which the prefix/suffix method handles naturally.`,
    cpp: {
      code: cppT('vector<int> productExceptSelf(vector<int>& nums)', `${CPP_ARR}\n    vector<int> r = productExceptSelf(nums);\n    for (int i = 0; i < n; i++) cout << r[i] << (i + 1 < n ? " " : "\\n");`),
      stub: `    // Write your code here\n    return vector<int>(nums.size(), 0);`,
      sol: `    int n = nums.size();\n    vector<int> ans(n, 1);\n    for (int i = 1; i < n; i++) ans[i] = ans[i - 1] * nums[i - 1];\n    int suffix = 1;\n    for (int i = n - 1; i >= 0; i--) {\n        ans[i] *= suffix;\n        suffix *= nums[i];\n    }\n    return ans;`,
      sig: 'vector<int> productExceptSelf(vector<int>& nums)',
    },
    python: {
      code: pyT('def product_except_self(nums)', `${PY_ARR}\n    print(" ".join(map(str, product_except_self(nums))))`),
      stub: `    # Write your code here\n    return [0] * len(nums)`,
      sol: `    n = len(nums)\n    ans = [1] * n\n    for i in range(1, n):\n        ans[i] = ans[i - 1] * nums[i - 1]\n    suffix = 1\n    for i in range(n - 1, -1, -1):\n        ans[i] *= suffix\n        suffix *= nums[i]\n    return ans`,
      sig: 'def product_except_self(nums)',
    },
    java: {
      code: javaT('static int[] productExceptSelf(int[] nums)', `${JAVA_ARR}\n        int[] r = productExceptSelf(nums);\n        StringBuilder sb = new StringBuilder();\n        for (int i = 0; i < n; i++) sb.append(r[i]).append(i + 1 < n ? " " : "");\n        System.out.println(sb);`),
      stub: `        // Write your code here\n        return new int[nums.length];`,
      sig: 'static int[] productExceptSelf(int[] nums)',
    },
    c: {
      code: cT(`${C_INC}\n\n/* Write answer[i] into out[i] for every i. */`, 'void productExceptSelf(int* nums, int n, int* out)', `${C_ARR}\n    int* out = (int*)malloc(n * sizeof(int));\n    productExceptSelf(nums, n, out);\n    for (int i = 0; i < n; i++) printf("%d%c", out[i], i + 1 < n ? ' ' : '\\n');\n    free(nums);\n    free(out);`),
      stub: `    /* Write your code here */`,
      sig: 'void productExceptSelf(int* nums, int n, int* out)',
    },
    tests: [
      ["4\n1 2 3 4","24 12 8 6",true],
      ["5\n-1 1 0 -3 3","0 0 9 0 0",true],
      ["2\n2 3","3 2",false],
      ["3\n0 0 5","0 0 0",false],
      ["5\n1 1 1 1 1","1 1 1 1 1",false],
      ["5\n-2 3 -4 5 1","-60 40 -30 24 120",false],
      ["30\n1 1 1 1 1 -1 1 1 1 1 -1 1 1 1 1 -1 1 1 1 1 -1 1 1 1 1 -1 1 1 1 1","-1 -1 -1 -1 -1 1 -1 -1 -1 -1 1 -1 -1 -1 -1 1 -1 -1 -1 -1 1 -1 -1 -1 -1 1 -1 -1 -1 -1",false]
    ],
  }),
  // ------------------------------------------------------------------ 12
  P({
    serialNumber: 9012, title: 'Climbing Stairs', difficulty: 'Easy',
    tags: ['Math', 'Dynamic Programming'], companies: ['Amazon', 'Adobe', 'Apple', 'Infosys'],
    description:
`You are climbing a staircase that has \`n\` steps. Each time you can climb either **1** or **2** steps.

In how many distinct ways can you climb to the top?

**Input format**: a single integer n.

**Output format**: a single integer, the number of distinct ways.`,
    constraints: `1 <= n <= 45`,
    examples: [
      { input: '2', output: '2', explanation: '1 + 1 and 2.' },
      { input: '3', output: '3', explanation: '1 + 1 + 1, 1 + 2 and 2 + 1.' },
      { input: '5', output: '8', explanation: 'ways(5) = ways(4) + ways(3) = 5 + 3.' },
    ],
    editorial: `## Climbing Stairs\n\nTo stand on step n you came from step n-1 (one step) or step n-2 (two steps), so \`ways(n) = ways(n-1) + ways(n-2)\` with ways(1) = 1 and ways(2) = 2. This is the Fibonacci sequence.\n\n**Plain recursion** is exponential. **Memoization / bottom-up DP** is O(n) time; keeping only the last two values makes it O(1) space.\n\nFor n = 45 the answer is 1836311903, which still fits in a signed 32-bit integer.`,
    cpp: {
      code: cppT('int climbStairs(int n)', `    int n;\n    cin >> n;\n    cout << climbStairs(n) << endl;`),
      stub: `    // Write your code here\n    return 0;`,
      sol: `    long long a = 1, b = 1;\n    for (int i = 2; i <= n; i++) {\n        long long c = a + b;\n        a = b;\n        b = c;\n    }\n    return (int)b;`,
      sig: 'int climbStairs(int n)',
    },
    python: {
      code: pyT('def climb_stairs(n)', `    n = int(sys.stdin.readline())\n    print(climb_stairs(n))`),
      stub: `    # Write your code here\n    return 0`,
      sol: `    a, b = 1, 1\n    for _ in range(2, n + 1):\n        a, b = b, a + b\n    return b`,
      sig: 'def climb_stairs(n)',
    },
    java: {
      code: javaT('static int climbStairs(int n)', `        int n = sc.nextInt();\n        System.out.println(climbStairs(n));`),
      stub: `        // Write your code here\n        return 0;`,
      sig: 'static int climbStairs(int n)',
    },
    c: {
      code: cT('#include <stdio.h>', 'int climbStairs(int n)', `    int n;\n    scanf("%d", &n);\n    printf("%d\\n", climbStairs(n));`),
      stub: `    /* Write your code here */\n    return 0;`,
      sig: 'int climbStairs(int n)',
    },
    tests: [
      ["2","2",true],
      ["3","3",true],
      ["5","8",true],
      ["1","1",false],
      ["10","89",false],
      ["20","10946",false],
      ["45","1836311903",false],
      ["30","1346269",false]
    ],
  }),
  // ------------------------------------------------------------------ 13
  P({
    serialNumber: 9013, title: 'Reverse Linked List', difficulty: 'Easy',
    tags: ['Linked List', 'Recursion'], companies: ['Microsoft', 'Amazon', 'Apple', 'Adobe'],
    description:
`Given the head of a singly linked list, reverse the list and return the reversed list.

To keep the input simple, the list is given as an array of node values from head to tail. Your function receives the values in that order and must return the values of the reversed list (from its new head to its new tail). Think of the in-place pointer reversal while you write it.

**Input format**
- Line 1: integer n (number of nodes)
- Line 2: n space-separated integers (values from head to tail)

**Output format**: the n values of the reversed list, space separated.`,
    constraints: `1 <= n <= 5000\n-5000 <= value <= 5000`,
    examples: [
      { input: '5\n1 2 3 4 5', output: '5 4 3 2 1', explanation: 'The list 1 -> 2 -> 3 -> 4 -> 5 becomes 5 -> 4 -> 3 -> 2 -> 1.' },
      { input: '2\n1 2', output: '2 1', explanation: 'Two nodes simply swap places.' },
      { input: '1\n7', output: '7', explanation: 'A single node is its own reverse.' },
    ],
    editorial: `## Reverse Linked List\n\n**Iterative**: walk the list keeping \`prev\`, \`cur\` and \`next\`; point \`cur.next\` at \`prev\`, then advance all three. O(n) time, O(1) space.\n\n**Recursive**: reverse the rest of the list, then attach the head at the tail of the reversed part. O(n) time but O(n) call stack.\n\nIn this array-based version the same idea becomes a two-pointer swap from both ends. Remember to save \`next\` before overwriting the pointer in the real linked-list version.`,
    cpp: {
      code: cppT('vector<int> reverseList(vector<int>& values)', `    int n;\n    cin >> n;\n    vector<int> values(n);\n    for (auto &x : values) cin >> x;\n    vector<int> r = reverseList(values);\n    for (int i = 0; i < (int)r.size(); i++) cout << r[i] << (i + 1 < (int)r.size() ? " " : "\\n");`),
      stub: `    // Write your code here\n    return values;`,
      sol: `    vector<int> r(values.rbegin(), values.rend());\n    return r;`,
      sig: 'vector<int> reverseList(vector<int>& values)',
    },
    python: {
      code: pyT('def reverse_list(values)', `    data = sys.stdin.read().split()\n    n = int(data[0])\n    values = list(map(int, data[1:1 + n]))\n    print(" ".join(map(str, reverse_list(values))))`),
      stub: `    # Write your code here\n    return values`,
      sol: `    prev = []\n    for v in values:\n        prev.insert(0, v)\n    return prev`,
      sig: 'def reverse_list(values)',
    },
    java: {
      code: javaT('static int[] reverseList(int[] values)', `        int n = sc.nextInt();\n        int[] values = new int[n];\n        for (int i = 0; i < n; i++) values[i] = sc.nextInt();\n        int[] r = reverseList(values);\n        StringBuilder sb = new StringBuilder();\n        for (int i = 0; i < r.length; i++) sb.append(r[i]).append(i + 1 < r.length ? " " : "");\n        System.out.println(sb);`),
      stub: `        // Write your code here\n        return values;`,
      sig: 'static int[] reverseList(int[] values)',
    },
    c: {
      code: cT(`${C_INC}\n\n/* Write the reversed values into out[0..n-1]. */`, 'void reverseList(int* values, int n, int* out)', `    int n;\n    scanf("%d", &n);\n    int* values = (int*)malloc(n * sizeof(int));\n    int* out = (int*)malloc(n * sizeof(int));\n    for (int i = 0; i < n; i++) scanf("%d", &values[i]);\n    reverseList(values, n, out);\n    for (int i = 0; i < n; i++) printf("%d%c", out[i], i + 1 < n ? ' ' : '\\n');\n    free(values);\n    free(out);`),
      stub: `    /* Write your code here */`,
      sig: 'void reverseList(int* values, int n, int* out)',
    },
    tests: [
      ["5\n1 2 3 4 5","5 4 3 2 1",true],
      ["2\n1 2","2 1",true],
      ["1\n7","7",true],
      ["4\n-5 0 5 10","10 5 0 -5",false],
      ["25\n-3202 -2179 3813 -1080 2753 2178 -4095 2379 3423 594 -2866 4034 -1000 -2950 1789 3209 5000 -4964 1582 -4781 -1481 -3907 111 4124 4859","4859 4124 111 -3907 -1481 -4781 1582 -4964 5000 3209 1789 -2950 -1000 4034 -2866 594 3423 2379 -4095 2178 2753 -1080 3813 -2179 -3202",false],
      ["3\n3 3 3","3 3 3",false]
    ],
  }),
  // ------------------------------------------------------------------ 14
  P({
    serialNumber: 9014, title: 'Binary Search', difficulty: 'Easy',
    tags: ['Array', 'Binary Search'], companies: ['Google', 'Amazon', 'Microsoft', 'Oracle'],
    description:
`Given an array of integers \`nums\` sorted in **ascending order** (all values distinct) and an integer \`target\`, return the index of \`target\` in \`nums\`, or \`-1\` if it is not present.

You must write an algorithm with **O(log n)** runtime complexity.

**Input format**
- Line 1: integer n
- Line 2: n space-separated sorted integers
- Line 3: the integer target

**Output format**: a single integer, the index (0-based) or -1.`,
    constraints: `1 <= n <= 10^5\n-10^9 <= nums[i], target <= 10^9\nAll values in nums are distinct and sorted in ascending order.`,
    examples: [
      { input: '6\n-1 0 3 5 9 12\n9', output: '4', explanation: '9 exists at index 4.' },
      { input: '6\n-1 0 3 5 9 12\n2', output: '-1', explanation: '2 is not in the array.' },
      { input: '1\n5\n5', output: '0', explanation: 'A single-element array containing the target.' },
    ],
    editorial: `## Binary Search\n\nKeep a search window \`[lo, hi]\`. Compare the middle element with the target and discard the half that cannot contain it. Each step halves the window, so the loop runs O(log n) times.\n\nCompute the midpoint as \`lo + (hi - lo) / 2\` to avoid integer overflow, and be consistent about whether \`hi\` is inclusive. Typical bugs are infinite loops from \`lo = mid\` and off-by-one errors at the boundaries.\n\nTime O(log n), space O(1).`,
    cpp: {
      code: cppT('int search(vector<int>& nums, int target)', `${CPP_ARR}\n    int target;\n    cin >> target;\n    cout << search(nums, target) << endl;`),
      stub: `    // Write your code here\n    return -1;`,
      sol: `    int lo = 0, hi = (int)nums.size() - 1;\n    while (lo <= hi) {\n        int mid = lo + (hi - lo) / 2;\n        if (nums[mid] == target) return mid;\n        if (nums[mid] < target) lo = mid + 1;\n        else hi = mid - 1;\n    }\n    return -1;`,
      sig: 'int search(vector<int>& nums, int target)',
    },
    python: {
      code: pyT('def search(nums, target)', `${PY_ARR}\n    target = int(data[1 + n])\n    print(search(nums, target))`),
      stub: `    # Write your code here\n    return -1`,
      sol: `    lo, hi = 0, len(nums) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if nums[mid] == target:\n            return mid\n        if nums[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1`,
      sig: 'def search(nums, target)',
    },
    java: {
      code: javaT('static int search(int[] nums, int target)', `${JAVA_ARR}\n        int target = sc.nextInt();\n        System.out.println(search(nums, target));`),
      stub: `        // Write your code here\n        return -1;`,
      sig: 'static int search(int[] nums, int target)',
    },
    c: {
      code: cT(C_INC, 'int search(int* nums, int n, int target)', `${C_ARR}\n    int target;\n    scanf("%d", &target);\n    printf("%d\\n", search(nums, n, target));\n    free(nums);`),
      stub: `    /* Write your code here */\n    return -1;`,
      sig: 'int search(int* nums, int n, int target)',
    },
    tests: [
      ["6\n-1 0 3 5 9 12\n9","4",true],
      ["6\n-1 0 3 5 9 12\n2","-1",true],
      ["1\n5\n5","0",true],
      ["1\n5\n4","-1",false],
      ["6\n-1 0 3 5 9 12\n-1","0",false],
      ["6\n-1 0 3 5 9 12\n12","5",false],
      ["30\n-769 -740 -719 -631 -391 -321 -312 -291 -253 -234 -161 -103 -100 -97 -41 -20 149 205 206 251 277 312 340 450 541 701 807 860 887 955\n205","17",false],
      ["30\n-769 -740 -719 -631 -391 -321 -312 -291 -253 -234 -161 -103 -100 -97 -41 -20 149 205 206 251 277 312 340 450 541 701 807 860 887 955\n-770","-1",false],
      ["2\n999999999 1000000000\n1000000000","1",false]
    ],
  }),
  // ------------------------------------------------------------------ 15
  P({
    serialNumber: 9015, title: 'Kth Largest Element in an Array', difficulty: 'Medium',
    tags: ['Array', 'Heap', 'Sorting'], companies: ['Meta', 'Amazon', 'Microsoft', 'Walmart'],
    description:
`Given an integer array \`nums\` and an integer \`k\`, return the **k-th largest element** in the array.

Note that it is the k-th largest element in *sorted order*, not the k-th distinct element. Duplicates count.

**Input format**
- Line 1: integer n
- Line 2: n space-separated integers
- Line 3: the integer k

**Output format**: a single integer.`,
    constraints: `1 <= k <= n <= 10^5\n-10^9 <= nums[i] <= 10^9`,
    examples: [
      { input: '6\n3 2 1 5 6 4\n2', output: '5', explanation: 'Sorted descending: 6 5 4 3 2 1, the 2nd largest is 5.' },
      { input: '9\n3 2 3 1 2 4 5 5 6\n4', output: '4', explanation: 'Sorted descending: 6 5 5 4 3 3 2 2 1, the 4th is 4.' },
    ],
    editorial: `## Kth Largest Element in an Array\n\n**Sort** the array: O(n log n).\n\n**Min-heap of size k**: push each element and pop the smallest whenever the heap grows beyond k. The heap root is the answer. O(n log k) time, O(k) space.\n\n**Quickselect**: partition around a (random) pivot and recurse into only the side containing the k-th position. Average O(n), worst case O(n^2) without randomisation.\n\nPick the approach that matches the constraints; for interviews, mention all three.`,
    cpp: {
      code: cppT('int findKthLargest(vector<int>& nums, int k)', `${CPP_ARR}\n    int k;\n    cin >> k;\n    cout << findKthLargest(nums, k) << endl;`),
      stub: `    // Write your code here\n    return 0;`,
      sol: `    priority_queue<int, vector<int>, greater<int>> pq;\n    for (int x : nums) {\n        pq.push(x);\n        if ((int)pq.size() > k) pq.pop();\n    }\n    return pq.top();`,
      sig: 'int findKthLargest(vector<int>& nums, int k)',
    },
    python: {
      code: pyT('def find_kth_largest(nums, k)', `${PY_ARR}\n    k = int(data[1 + n])\n    print(find_kth_largest(nums, k))`),
      stub: `    # Write your code here\n    return 0`,
      sol: `    import heapq\n    heap = []\n    for x in nums:\n        heapq.heappush(heap, x)\n        if len(heap) > k:\n            heapq.heappop(heap)\n    return heap[0]`,
      sig: 'def find_kth_largest(nums, k)',
    },
    java: {
      code: javaT('static int findKthLargest(int[] nums, int k)', `${JAVA_ARR}\n        int k = sc.nextInt();\n        System.out.println(findKthLargest(nums, k));`),
      stub: `        // Write your code here\n        return 0;`,
      sig: 'static int findKthLargest(int[] nums, int k)',
    },
    c: {
      code: cT(C_INC, 'int findKthLargest(int* nums, int n, int k)', `${C_ARR}\n    int k;\n    scanf("%d", &k);\n    printf("%d\\n", findKthLargest(nums, n, k));\n    free(nums);`),
      stub: `    /* Write your code here */\n    return 0;`,
      sig: 'int findKthLargest(int* nums, int n, int k)',
    },
    tests: [
      ["6\n3 2 1 5 6 4\n2","5",true],
      ["9\n3 2 3 1 2 4 5 5 6\n4","4",true],
      ["1\n1\n1","1",false],
      ["4\n-1 -1 -2 -3\n3","-2",false],
      ["4\n7 7 7 7\n4","7",false],
      ["50\n-8109 15075 -27865 26892 -75489 -38033 -63197 15743 -99756 -80231 74694 -50231 83066 -81356 -28930 10721 -98667 -57419 -70724 54053 -55709 -97403 -33842 18165 -24054 35923 45179 -76322 -80548 21786 -74638 -21613 -84862 -45582 54171 -46519 5276 -36080 -17539 46703 48748 -74401 29635 98025 -81287 -51590 -22896 73508 86410 -16881\n17","15075",false],
      ["30\n182080388 -170688353 -557888325 -591765246 426998691 468551832 710713959 -375536945 -160769400 -212934944 934728422 -701673093 68141063 975374944 450093041 -409278818 -351521366 370710747 -222737301 666729289 40536606 666602071 283440633 492131960 422267269 897864228 -75112000 670931673 -985400709 357224210\n1","975374944",false]
    ],
  }),
  // ------------------------------------------------------------------ 16
  P({
    serialNumber: 9016, title: 'Top K Frequent Elements', difficulty: 'Medium',
    tags: ['Array', 'Hash Table', 'Heap', 'Sorting'], companies: ['Amazon', 'Meta', 'Google', 'Uber', 'Netflix'],
    description:
`Given an integer array \`nums\` and an integer \`k\`, return the \`k\` most frequent elements.

The answer is guaranteed to be **unique** (no tie at the boundary of the top k). Print the k elements in **ascending order of value**; your function may return them in any order because the driver code sorts them.

**Input format**
- Line 1: integer n
- Line 2: n space-separated integers
- Line 3: the integer k

**Output format**: k space-separated integers in ascending order.`,
    constraints: `1 <= k <= number of distinct elements <= n <= 10^5\n-10^4 <= nums[i] <= 10^4\nThe set of the k most frequent elements is unique.`,
    examples: [
      { input: '6\n1 1 1 2 2 3\n2', output: '1 2', explanation: '1 appears 3 times and 2 appears twice.' },
      { input: '1\n1\n1', output: '1', explanation: 'Only one element.' },
      { input: '10\n4 4 4 4 5 5 5 6 6 7\n3', output: '4 5 6', explanation: 'Frequencies 4, 3, 2 and 1.' },
    ],
    editorial: `## Top K Frequent Elements\n\n1. Count frequencies with a hash map: O(n).\n2. **Sort** the (value, count) pairs by count: O(d log d) where d is the number of distinct values.\n3. **Min-heap of size k** keyed by count: O(d log k).\n4. **Bucket sort**: frequencies are at most n, so place each value in \`bucket[count]\` and read buckets from high to low. O(n) overall.\n\nThe bucket approach is the classic answer to the "better than O(n log n)" follow-up.`,
    cpp: {
      code: cppT('vector<int> topKFrequent(vector<int>& nums, int k)', `${CPP_ARR}\n    int k;\n    cin >> k;\n    vector<int> r = topKFrequent(nums, k);\n    sort(r.begin(), r.end());\n    for (int i = 0; i < (int)r.size(); i++) cout << r[i] << (i + 1 < (int)r.size() ? " " : "\\n");`),
      stub: `    // Write your code here\n    return {};`,
      sol: `    unordered_map<int, int> cnt;\n    for (int x : nums) cnt[x]++;\n    vector<pair<int, int>> items(cnt.begin(), cnt.end());\n    sort(items.begin(), items.end(), [](const pair<int, int>& a, const pair<int, int>& b) {\n        return a.second > b.second;\n    });\n    vector<int> res;\n    for (int i = 0; i < k; i++) res.push_back(items[i].first);\n    return res;`,
      sig: 'vector<int> topKFrequent(vector<int>& nums, int k)',
    },
    python: {
      code: pyT('def top_k_frequent(nums, k)', `${PY_ARR}\n    k = int(data[1 + n])\n    print(" ".join(map(str, sorted(top_k_frequent(nums, k)))))`),
      stub: `    # Write your code here\n    return []`,
      sol: `    from collections import Counter\n    return [v for v, _ in Counter(nums).most_common(k)]`,
      sig: 'def top_k_frequent(nums, k)',
    },
    java: {
      code: javaT('static int[] topKFrequent(int[] nums, int k)', `${JAVA_ARR}\n        int k = sc.nextInt();\n        int[] r = topKFrequent(nums, k);\n        Arrays.sort(r);\n        StringBuilder sb = new StringBuilder();\n        for (int i = 0; i < r.length; i++) sb.append(r[i]).append(i + 1 < r.length ? " " : "");\n        System.out.println(sb);`),
      stub: `        // Write your code here\n        return new int[0];`,
      sig: 'static int[] topKFrequent(int[] nums, int k)',
    },
    c: {
      code: cT(`${C_INC}\n\n/* Write the k most frequent values into out[0..k-1] (any order). */`, 'void topKFrequent(int* nums, int n, int k, int* out)', `${C_ARR}\n    int k;\n    scanf("%d", &k);\n    int* out = (int*)malloc(k * sizeof(int));\n    topKFrequent(nums, n, k, out);\n    for (int i = 0; i < k; i++)\n        for (int j = i + 1; j < k; j++)\n            if (out[j] < out[i]) { int t = out[i]; out[i] = out[j]; out[j] = t; }\n    for (int i = 0; i < k; i++) printf("%d%c", out[i], i + 1 < k ? ' ' : '\\n');\n    free(nums);\n    free(out);`),
      stub: `    /* Write your code here */`,
      sig: 'void topKFrequent(int* nums, int n, int k, int* out)',
    },
    tests: [
      ["6\n1 1 1 2 2 3\n2","1 2",true],
      ["1\n1\n1","1",true],
      ["10\n4 4 4 4 5 5 5 6 6 7\n3","4 5 6",true],
      ["6\n-1 -1 -1 -2 -2 3\n2","-2 -1",false],
      ["11\n5 3 3 1 1 1 5 5 5 2 2\n1","5",false],
      ["25\n11 11 11 11 11 11 11 11 11 -4 -4 -4 -4 -4 -4 8 8 8 8 0 0 0 5 5 3\n4","-4 0 8 11",false],
      ["25\n11 11 11 11 11 11 11 11 11 -4 -4 -4 -4 -4 -4 8 8 8 8 0 0 0 5 5 3\n1","11",false],
      ["4\n9 8 7 6\n4","6 7 8 9",false]
    ],
  }),
  // ------------------------------------------------------------------ 17
  P({
    serialNumber: 9017, title: 'Group Anagrams', difficulty: 'Medium',
    tags: ['String', 'Hash Table', 'Sorting'], companies: ['Amazon', 'Meta', 'Microsoft', 'Swiggy'],
    description:
`Given an array of strings \`words\`, group the anagrams together. Two words are anagrams if one is a rearrangement of the letters of the other.

Your function returns the groups in any order. The driver code sorts the words inside each group and then sorts the groups, and prints **one group per line**.

**Input format**
- Line 1: integer n
- Line 2: n space-separated lowercase words

**Output format**: one line per group, words of the group in lexicographic order separated by spaces; the lines themselves are in lexicographic order.`,
    constraints: `1 <= n <= 10^4\n1 <= words[i].length <= 100\nwords[i] consists of lowercase English letters.`,
    examples: [
      { input: '6\neat tea tan ate nat bat', output: 'ate eat tea\nbat\nnat tan', explanation: 'eat, tea and ate are anagrams; tan and nat are anagrams; bat is alone.' },
      { input: '1\na', output: 'a', explanation: 'A single word forms a single group.' },
    ],
    editorial: `## Group Anagrams\n\nAnagrams share the same **canonical form**. Two options:\n\n- Sort the letters of each word and use the sorted string as the hash-map key: O(n * L log L).\n- Use a 26-length letter-count tuple as the key: O(n * L).\n\nAppend every word to the list stored under its key and return the map values.\n\nThe driver code sorts groups so the output is deterministic regardless of the hash-map iteration order.`,
    cpp: {
      code: cppT('vector<vector<string>> groupAnagrams(vector<string>& words)', `    int n;\n    cin >> n;\n    vector<string> words(n);\n    for (auto &w : words) cin >> w;\n    vector<vector<string>> groups = groupAnagrams(words);\n    vector<string> lines;\n    for (auto &g : groups) {\n        sort(g.begin(), g.end());\n        string line;\n        for (size_t i = 0; i < g.size(); i++) line += (i ? " " : "") + g[i];\n        lines.push_back(line);\n    }\n    sort(lines.begin(), lines.end());\n    for (auto &l : lines) cout << l << "\\n";`),
      stub: `    // Write your code here\n    return {};`,
      sol: `    unordered_map<string, vector<string>> groups;\n    for (auto &w : words) {\n        string key = w;\n        sort(key.begin(), key.end());\n        groups[key].push_back(w);\n    }\n    vector<vector<string>> res;\n    for (auto &kv : groups) res.push_back(kv.second);\n    return res;`,
      sig: 'vector<vector<string>> groupAnagrams(vector<string>& words)',
    },
    python: {
      code: pyT('def group_anagrams(words)', `    data = sys.stdin.read().split()\n    n = int(data[0])\n    words = data[1:1 + n]\n    groups = [sorted(g) for g in group_anagrams(words)]\n    for line in sorted(" ".join(g) for g in groups):\n        print(line)`),
      stub: `    # Write your code here\n    return []`,
      sol: `    groups = {}\n    for w in words:\n        groups.setdefault("".join(sorted(w)), []).append(w)\n    return list(groups.values())`,
      sig: 'def group_anagrams(words)',
    },
    java: {
      code: javaT('static List<List<String>> groupAnagrams(String[] words)', `        int n = sc.nextInt();\n        String[] words = new String[n];\n        for (int i = 0; i < n; i++) words[i] = sc.next();\n        List<String> lines = new ArrayList<>();\n        for (List<String> g : groupAnagrams(words)) {\n            Collections.sort(g);\n            lines.add(String.join(" ", g));\n        }\n        Collections.sort(lines);\n        for (String l : lines) System.out.println(l);`),
      stub: `        // Write your code here\n        return new ArrayList<>();`,
      sig: 'static List<List<String>> groupAnagrams(String[] words)',
    },
    c: {
      code: cT(`${C_INC}\n#include <string.h>\n\n/* Set group[i] so that words[i] and words[j] are anagrams exactly when group[i] == group[j]. */`, 'void groupAnagrams(char** words, int n, int* group)', `    int n;\n    scanf("%d", &n);\n    char** words = (char**)malloc(n * sizeof(char*));\n    for (int i = 0; i < n; i++) {\n        words[i] = (char*)malloc(128);\n        scanf("%127s", words[i]);\n    }\n    int* group = (int*)malloc(n * sizeof(int));\n    groupAnagrams(words, n, group);\n    for (int i = 0; i < n; i++) {\n        int first = 1;\n        for (int j = 0; j < n; j++)\n            if (group[j] == group[i] && j < i) { first = 0; break; }\n        if (!first) continue;\n        int printed = 0;\n        for (int j = 0; j < n; j++) {\n            if (group[j] != group[i]) continue;\n            printf("%s%s", printed ? " " : "", words[j]);\n            printed = 1;\n        }\n        printf("\\n");\n    }`),
      stub: `    /* Write your code here */`,
      sig: 'void groupAnagrams(char** words, int n, int* group)',
    },
    tests: [
      ["6\neat tea tan ate nat bat","ate eat tea\nbat\nnat tan",true],
      ["1\na","a",true],
      ["9\nabc bca cab xyz zyx abc aab aba baa","aab aba baa\nabc abc bca cab\nxyz zyx",false],
      ["9\nlisten silent enlist google gogole cat act tac dog","act cat tac\ndog\nenlist listen silent\ngogole google",false],
      ["7\nab ba abc cba a b aa","a\naa\nab ba\nabc cba\nb",false]
    ],
  }),
  // ------------------------------------------------------------------ 18
  P({
    serialNumber: 9018, title: 'Daily Temperatures', difficulty: 'Medium',
    tags: ['Array', 'Stack', 'Monotonic Stack'], companies: ['Google', 'Amazon', 'Meta', 'Paytm'],
    description:
`Given an array \`temperatures\` of daily temperatures, return an array \`answer\` such that \`answer[i]\` is the number of days you have to wait after day i to get a **warmer** temperature. If there is no future day for which this is possible, \`answer[i] = 0\`.

**Input format**
- Line 1: integer n
- Line 2: n space-separated integers (temperatures)

**Output format**: n space-separated integers.`,
    constraints: `1 <= n <= 10^5\n30 <= temperatures[i] <= 100`,
    examples: [
      { input: '8\n73 74 75 71 69 72 76 73', output: '1 1 4 2 1 1 0 0', explanation: 'Day 3 (75) waits 4 days for 76 on day 7.' },
      { input: '4\n30 40 50 60', output: '1 1 1 0', explanation: 'Each day is followed by a warmer one except the last.' },
      { input: '3\n30 60 90', output: '1 1 0', explanation: 'Strictly increasing temperatures.' },
    ],
    editorial: `## Daily Temperatures\n\n**Brute force**: for each day scan forward until a warmer day: O(n^2).\n\n**Monotonic stack**: keep a stack of indices whose answer is still unknown, with decreasing temperatures from bottom to top. For each new day, pop every index with a lower temperature and set \`answer[idx] = today - idx\`, then push today. Each index is pushed and popped once.\n\nTime O(n), space O(n).`,
    cpp: {
      code: cppT('vector<int> dailyTemperatures(vector<int>& temps)', `    int n;\n    cin >> n;\n    vector<int> temps(n);\n    for (auto &x : temps) cin >> x;\n    vector<int> r = dailyTemperatures(temps);\n    for (int i = 0; i < n; i++) cout << r[i] << (i + 1 < n ? " " : "\\n");`),
      stub: `    // Write your code here\n    return vector<int>(temps.size(), 0);`,
      sol: `    int n = temps.size();\n    vector<int> ans(n, 0);\n    stack<int> st;\n    for (int i = 0; i < n; i++) {\n        while (!st.empty() && temps[st.top()] < temps[i]) {\n            ans[st.top()] = i - st.top();\n            st.pop();\n        }\n        st.push(i);\n    }\n    return ans;`,
      sig: 'vector<int> dailyTemperatures(vector<int>& temps)',
    },
    python: {
      code: pyT('def daily_temperatures(temps)', `    data = sys.stdin.read().split()\n    n = int(data[0])\n    temps = list(map(int, data[1:1 + n]))\n    print(" ".join(map(str, daily_temperatures(temps))))`),
      stub: `    # Write your code here\n    return [0] * len(temps)`,
      sol: `    ans = [0] * len(temps)\n    stack = []\n    for i, t in enumerate(temps):\n        while stack and temps[stack[-1]] < t:\n            j = stack.pop()\n            ans[j] = i - j\n        stack.append(i)\n    return ans`,
      sig: 'def daily_temperatures(temps)',
    },
    java: {
      code: javaT('static int[] dailyTemperatures(int[] temps)', `        int n = sc.nextInt();\n        int[] temps = new int[n];\n        for (int i = 0; i < n; i++) temps[i] = sc.nextInt();\n        int[] r = dailyTemperatures(temps);\n        StringBuilder sb = new StringBuilder();\n        for (int i = 0; i < n; i++) sb.append(r[i]).append(i + 1 < n ? " " : "");\n        System.out.println(sb);`),
      stub: `        // Write your code here\n        return new int[temps.length];`,
      sig: 'static int[] dailyTemperatures(int[] temps)',
    },
    c: {
      code: cT(`${C_INC}\n\n/* Write answer[i] into out[i] for every i. */`, 'void dailyTemperatures(int* temps, int n, int* out)', `    int n;\n    scanf("%d", &n);\n    int* temps = (int*)malloc(n * sizeof(int));\n    int* out = (int*)malloc(n * sizeof(int));\n    for (int i = 0; i < n; i++) scanf("%d", &temps[i]);\n    dailyTemperatures(temps, n, out);\n    for (int i = 0; i < n; i++) printf("%d%c", out[i], i + 1 < n ? ' ' : '\\n');\n    free(temps);\n    free(out);`),
      stub: `    /* Write your code here */`,
      sig: 'void dailyTemperatures(int* temps, int n, int* out)',
    },
    tests: [
      ["8\n73 74 75 71 69 72 76 73","1 1 4 2 1 1 0 0",true],
      ["4\n30 40 50 60","1 1 1 0",true],
      ["3\n30 60 90","1 1 0",true],
      ["1\n50","0",false],
      ["4\n90 80 70 60","0 0 0 0",false],
      ["5\n55 55 55 56 55","3 2 1 0 0",false],
      ["45\n33 91 37 69 70 92 42 72 83 93 40 42 70 63 53 72 66 79 70 50 54 88 42 81 40 66 56 53 34 43 44 97 50 49 93 86 91 51 41 92 73 95 37 41 39","1 4 1 1 1 4 1 1 1 22 1 1 3 2 1 2 1 4 3 1 1 10 1 8 1 6 5 4 1 1 1 0 2 1 7 1 3 2 1 2 1 0 1 0 0",false]
    ],
  }),
  // ------------------------------------------------------------------ 19
  P({
    serialNumber: 9019, title: 'Course Schedule', difficulty: 'Medium',
    tags: ['Graph', 'Topological Sort', 'DFS', 'BFS'], companies: ['Amazon', 'Google', 'Microsoft', 'Atlassian'],
    description:
`There are \`numCourses\` courses labelled from \`0\` to \`numCourses - 1\`. You are given a list of prerequisite pairs \`(a, b)\`, meaning that you must take course \`b\` **before** course \`a\`.

Return \`true\` if you can finish all courses, otherwise \`false\`. This is equivalent to asking whether the prerequisite graph has **no cycle**.

**Input format**
- Line 1: two integers numCourses and m (the number of pairs)
- Next m lines: two integers a and b

**Output format**: print \`true\` or \`false\`.`,
    constraints: `1 <= numCourses <= 2000\n0 <= m <= 5000\n0 <= a, b < numCourses, a != b\nAll pairs are distinct.`,
    examples: [
      { input: '2 1\n1 0', output: 'true', explanation: 'Take course 0, then course 1.' },
      { input: '2 2\n1 0\n0 1', output: 'false', explanation: 'Courses 0 and 1 require each other: a cycle.' },
      { input: '4 3\n1 0\n2 1\n3 2', output: 'true', explanation: 'A simple chain 0 -> 1 -> 2 -> 3.' },
    ],
    editorial: `## Course Schedule\n\nModel courses as nodes and \`b -> a\` as directed edges. You can finish all courses exactly when the graph is a **DAG**.\n\n**Kahn's algorithm (BFS)**: compute in-degrees, start from all nodes with in-degree 0, repeatedly remove a node and decrement its neighbours. If every node gets removed there is no cycle.\n\n**DFS with colours**: mark nodes as unvisited / in-progress / done; meeting an in-progress node means a cycle.\n\nTime O(V + E), space O(V + E).`,
    cpp: {
      code: cppT('bool canFinish(int numCourses, vector<vector<int>>& prerequisites)', `    int n, m;\n    cin >> n >> m;\n    vector<vector<int>> pre(m, vector<int>(2));\n    for (auto &p : pre) cin >> p[0] >> p[1];\n    cout << (canFinish(n, pre) ? "true" : "false") << endl;`),
      stub: `    // Write your code here\n    return false;`,
      sol: `    vector<vector<int>> adj(numCourses);\n    vector<int> indeg(numCourses, 0);\n    for (auto &p : prerequisites) {\n        adj[p[1]].push_back(p[0]);\n        indeg[p[0]]++;\n    }\n    queue<int> q;\n    for (int i = 0; i < numCourses; i++) if (indeg[i] == 0) q.push(i);\n    int taken = 0;\n    while (!q.empty()) {\n        int u = q.front();\n        q.pop();\n        taken++;\n        for (int v : adj[u]) if (--indeg[v] == 0) q.push(v);\n    }\n    return taken == numCourses;`,
      sig: 'bool canFinish(int numCourses, vector<vector<int>>& prerequisites)',
    },
    python: {
      code: pyT('def can_finish(num_courses, prerequisites)', `    data = sys.stdin.read().split()\n    n, m = int(data[0]), int(data[1])\n    pre = [(int(data[2 + 2 * i]), int(data[3 + 2 * i])) for i in range(m)]\n    print("true" if can_finish(n, pre) else "false")`),
      stub: `    # Write your code here\n    return False`,
      sol: `    from collections import deque\n    adj = [[] for _ in range(num_courses)]\n    indeg = [0] * num_courses\n    for a, b in prerequisites:\n        adj[b].append(a)\n        indeg[a] += 1\n    q = deque(i for i in range(num_courses) if indeg[i] == 0)\n    taken = 0\n    while q:\n        u = q.popleft()\n        taken += 1\n        for v in adj[u]:\n            indeg[v] -= 1\n            if indeg[v] == 0:\n                q.append(v)\n    return taken == num_courses`,
      sig: 'def can_finish(num_courses, prerequisites)',
    },
    java: {
      code: javaT('static boolean canFinish(int numCourses, int[][] prerequisites)', `        int n = sc.nextInt(), m = sc.nextInt();\n        int[][] pre = new int[m][2];\n        for (int i = 0; i < m; i++) { pre[i][0] = sc.nextInt(); pre[i][1] = sc.nextInt(); }\n        System.out.println(canFinish(n, pre) ? "true" : "false");`),
      stub: `        // Write your code here\n        return false;`,
      sig: 'static boolean canFinish(int numCourses, int[][] prerequisites)',
    },
    c: {
      code: cT(`${C_INC}\n\n/* prerequisites[i][0] must be taken after prerequisites[i][1]. Return 1 if all courses can be finished. */`, 'int canFinish(int numCourses, int (*prerequisites)[2], int m)', `    int n, m;\n    scanf("%d %d", &n, &m);\n    int (*pre)[2] = malloc(sizeof(int[2]) * (m > 0 ? m : 1));\n    for (int i = 0; i < m; i++) scanf("%d %d", &pre[i][0], &pre[i][1]);\n    printf("%s\\n", canFinish(n, pre, m) ? "true" : "false");\n    free(pre);`),
      stub: `    /* Write your code here */\n    return 0;`,
      sig: 'int canFinish(int numCourses, int (*prerequisites)[2], int m)',
    },
    tests: [
      ["2 1\n1 0","true",true],
      ["2 2\n1 0\n0 1","false",true],
      ["4 3\n1 0\n2 1\n3 2","true",true],
      ["1 0","true",false],
      ["3 3\n0 1\n1 2\n2 0","false",false],
      ["5 5\n1 0\n2 0\n3 1\n3 2\n4 3","true",false],
      ["30 30\n1 0\n2 1\n3 2\n4 3\n5 4\n6 5\n7 6\n8 7\n9 8\n10 9\n11 10\n12 11\n13 12\n14 13\n15 14\n16 15\n17 16\n18 17\n19 18\n20 19\n21 20\n22 21\n23 22\n24 23\n25 24\n26 25\n27 26\n28 27\n29 28\n0 29","false",false],
      ["6 5\n1 0\n2 1\n4 3\n5 4\n3 5","false",false],
      ["30 29\n1 0\n2 1\n3 2\n4 3\n5 4\n6 5\n7 6\n8 7\n9 8\n10 9\n11 10\n12 11\n13 12\n14 13\n15 14\n16 15\n17 16\n18 17\n19 18\n20 19\n21 20\n22 21\n23 22\n24 23\n25 24\n26 25\n27 26\n28 27\n29 28","true",false]
    ],
  }),
  // ------------------------------------------------------------------ 20
  P({
    serialNumber: 9020, title: 'Edit Distance', difficulty: 'Hard',
    tags: ['String', 'Dynamic Programming'], companies: ['Google', 'Amazon', 'Microsoft', 'Uber', 'Directi'],
    description:
`Given two strings \`word1\` and \`word2\`, return the **minimum number of operations** required to convert \`word1\` into \`word2\`.

You may perform these operations on a word:
- Insert one character
- Delete one character
- Replace one character with another

**Input format**
- Line 1: the string word1
- Line 2: the string word2

**Output format**: a single integer.`,
    constraints: `1 <= word1.length, word2.length <= 500\nBoth strings consist of lowercase English letters.`,
    examples: [
      { input: 'horse\nros', output: '3', explanation: 'horse -> rorse (replace h) -> rose (delete r) -> ros (delete e).' },
      { input: 'intention\nexecution', output: '5', explanation: 'delete t, replace i with e, replace n with x, replace n with c, insert u.' },
      { input: 'abc\nabc', output: '0', explanation: 'The strings are already equal.' },
    ],
    editorial: `## Edit Distance\n\nLet \`dp[i][j]\` be the edit distance between the first i characters of word1 and the first j characters of word2.\n\n- If the characters match: \`dp[i][j] = dp[i-1][j-1]\`.\n- Otherwise: \`dp[i][j] = 1 + min(dp[i-1][j-1] (replace), dp[i-1][j] (delete), dp[i][j-1] (insert))\`.\n\nBase cases: \`dp[i][0] = i\` and \`dp[0][j] = j\`.\n\nTime O(m * n). Since row i only needs row i-1, space can be reduced to O(min(m, n)). Pure recursion without memoization is exponential.`,
    cpp: {
      code: cppT('int minDistance(string word1, string word2)', `    string a, b;\n    cin >> a >> b;\n    cout << minDistance(a, b) << endl;`),
      stub: `    // Write your code here\n    return 0;`,
      sol: `    int m = word1.size(), n = word2.size();\n    vector<vector<int>> dp(m + 1, vector<int>(n + 1, 0));\n    for (int i = 0; i <= m; i++) dp[i][0] = i;\n    for (int j = 0; j <= n; j++) dp[0][j] = j;\n    for (int i = 1; i <= m; i++) {\n        for (int j = 1; j <= n; j++) {\n            if (word1[i - 1] == word2[j - 1]) dp[i][j] = dp[i - 1][j - 1];\n            else dp[i][j] = 1 + min({dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]});\n        }\n    }\n    return dp[m][n];`,
      sig: 'int minDistance(string word1, string word2)',
    },
    python: {
      code: pyT('def min_distance(word1, word2)', `    data = sys.stdin.read().split()\n    print(min_distance(data[0], data[1]))`),
      stub: `    # Write your code here\n    return 0`,
      sol: `    m, n = len(word1), len(word2)\n    prev = list(range(n + 1))\n    for i in range(1, m + 1):\n        cur = [i] + [0] * n\n        for j in range(1, n + 1):\n            if word1[i - 1] == word2[j - 1]:\n                cur[j] = prev[j - 1]\n            else:\n                cur[j] = 1 + min(prev[j - 1], prev[j], cur[j - 1])\n        prev = cur\n    return prev[n]`,
      sig: 'def min_distance(word1, word2)',
    },
    java: {
      code: javaT('static int minDistance(String word1, String word2)', `        String a = sc.next(), b = sc.next();\n        System.out.println(minDistance(a, b));`),
      stub: `        // Write your code here\n        return 0;`,
      sig: 'static int minDistance(String word1, String word2)',
    },
    c: {
      code: cT(`${C_INC}\n#include <string.h>`, 'int minDistance(const char* word1, const char* word2)', `    static char a[512], b[512];\n    scanf("%511s %511s", a, b);\n    printf("%d\\n", minDistance(a, b));`),
      stub: `    /* Write your code here */\n    return 0;`,
      sig: 'int minDistance(const char* word1, const char* word2)',
    },
    tests: [
      ["horse\nros","3",true],
      ["intention\nexecution","5",true],
      ["abc\nabc","0",true],
      ["a\nb","1",false],
      ["abc\nxyz","3",false],
      ["sunday\nsaturday","3",false],
      ["kitten\nsitting","3",false],
      ["a\naaaa","3",false],
      ["bcbcbdbbbabbbaddabbcaddadabcacbdbcdcdabacdbdbabcbdacdddcdbbbddccbccdaccacbcbbadacdcadadadcacbadbaadadbdcdabcabdacbbdcadc\ncaabcbbacdcadbdbdadbcaaccbdbcdbaccaabcbbddbcdbbacdddccccbbccaadacbaccdddcaaadbbbdbdadbcabbdbcbcabadccdbdbaacbd","62",false]
    ],
  }),
];

export const PROBLEMS = [...BASE_PROBLEMS, ...MORE_PROBLEMS, ...PROBLEMS_EXTRA];

// ---------------------------------------------------------------------------
// DISCUSSIONS
// ---------------------------------------------------------------------------
// comment: [authorKey, text, upvotes, downvotes, daysAgo]
const APPROACHES = {
  'Two Sum': {
    intro: `Let's collect the different ways to solve **Two Sum** in one place. Please add your approach, its complexity and any pitfalls you ran into. Upvote the comments that helped you!`,
    comments: [
      ['rahul', `Brute force: two nested loops checking every pair, O(n^2) time and O(1) space. It passes the samples but will TLE once n reaches 10^5, so treat it as a starting point only.`, 1, 1, 6],
      ['priya', `Better solution: one pass with a hash map (value -> index). For each x check whether target - x is already in the map, otherwise store x. O(n) time, O(n) space. This is what interviewers expect.`, 4, 0, 6],
      ['aakash', `Alternative approach: sort a copy of (value, index) pairs and use two pointers from both ends. O(n log n) time, but it uses O(1) extra space if you are allowed to modify the array. Handy when memory is tight, though you have to carry the original indices along.`, 3, 0, 5],
      ['sneha', `Watch out for duplicates! Input like [3, 3] with target 6 breaks the approach where you build the whole map first and then look up, because the second 3 overwrites the first. Insert after checking, or check that the found index differs from i.`, 3, 0, 5],
      ['admin', `Pitfall: do not use the same element twice. With nums = [3, 2, 4] and target = 6, a naive check for target - x == x wrongly returns index 0 twice. The one-pass map solves this naturally.`, 2, 1, 4],
      ['priya', `Tip for negatives: the map approach works unchanged with negative numbers and a negative target, while a two-pointer solution needs the array sorted first. Do not assume values are positive.`, 2, 0, 3],
    ],
  },
  'Valid Parentheses': {
    intro: `Share your approaches for **Valid Parentheses** here: the stack idea, edge cases, and anything that tripped you up.`,
    comments: [
      ['sneha', `My first idea was to count the opening and closing brackets of each type and compare. That fails on "([)]" because the counts match but the order is wrong. Counting is not enough, you need order.`, 1, 2, 7],
      ['aakash', `Better solution: a stack. Push openers, and on a closer check that the top is the matching opener. O(n) time, O(n) space. At the end the stack must be empty, otherwise something was never closed.`, 5, 0, 7],
      ['rahul', `Edge case: a closing bracket first, like ")(" or just ")". If you call top() on an empty stack in C++ it is undefined behaviour, so always check stack.empty() before accessing it. Also, an odd-length string can never be valid, which is a cheap early exit.`, 4, 0, 6],
      ['priya', `Alternative: repeatedly remove the substrings "()", "[]" and "{}" until nothing changes. It is easy to write in Python with str.replace in a loop, but it is O(n^2) in the worst case, so the stack is better for 10^5 characters.`, 2, 1, 5],
      ['admin', `Small optimization: store the closer-to-opener mapping in a lookup table instead of a chain of if statements. It makes adding new bracket types trivial and the code a lot shorter.`, 2, 0, 4],
    ],
  },
  'Best Time to Buy and Sell Stock': {
    intro: `Let's discuss approaches for **Best Time to Buy and Sell Stock**, from brute force to the single pass, plus the usual mistakes.`,
    comments: [
      ['rahul', `Brute force: for each day i try every later day j and take the max of prices[j] - prices[i]. O(n^2), which times out for n = 10^5 on the hidden tests.`, 1, 1, 8],
      ['sneha', `Better solution: one pass. Track the minimum price so far and the best profit if you sold today (price - minSoFar). O(n) time and O(1) space. It took me a while to see that you never need to look backwards for the best buy day.`, 5, 0, 8],
      ['aakash', `DP view: let dp[i] be the best profit ending at day i, which is max(0, dp[i-1] + prices[i] - prices[i-1]). This is Kadane's algorithm on the daily differences, so the problem is really a maximum subarray in disguise.`, 4, 0, 7],
      ['priya', `Edge cases to test: a single day (answer 0), strictly decreasing prices (answer 0), and all equal prices. Make sure you return 0 and never a negative profit.`, 3, 0, 6],
      ['admin', `Pitfall: do not simply take max(prices) - min(prices). The maximum may occur before the minimum, and you cannot sell before you buy. The order matters.`, 4, 0, 5],
    ],
  },
  'Longest Substring Without Repeating Characters': {
    intro: `Approaches and insights for **Longest Substring Without Repeating Characters**. Sliding window is the star here, but there are a few traps.`,
    comments: [
      ['rahul', `Brute force: generate all substrings and check each for duplicates with a set. O(n^3) naively, O(n^2) if you break early on the first duplicate. Fine for tiny inputs only.`, 1, 1, 9],
      ['priya', `Better solution: sliding window with a set. Expand right, and while s[right] is already in the set, remove s[left] and advance left. O(n) time, since every character enters and leaves the window at most once.`, 4, 0, 9],
      ['aakash', `Even better: store the last index of each character in a hash map or a 256-sized array, and jump left directly to lastIndex + 1 instead of shrinking one step at a time. Still O(n) but with fewer operations.`, 5, 0, 8],
      ['sneha', `Pitfall with the jump approach: for "abba" you must only ever move left forward. When you reach the final 'a', its last index is 0, which is already left of the window, so take max(left, last + 1) or check last >= left first.`, 4, 0, 7],
      ['admin', `Edge cases: the empty string (answer 0), a single character, and a string made of spaces. Spaces and symbols count as characters, so do not strip them.`, 2, 0, 6],
      ['rahul', `Remember it is a substring, not a subsequence. "pwke" in "pwwkew" is a subsequence, and the answer is "wke" with length 3.`, 3, 1, 5],
    ],
  },
  'Merge Intervals': {
    intro: `Thread for **Merge Intervals**: sorting strategies, the merge condition and the corner cases people miss.`,
    comments: [
      ['sneha', `Brute force: repeatedly compare every pair of intervals and merge any that overlap until nothing changes. It works but is O(n^2) per pass, and it needs several passes, so it will TLE for n = 10^5.`, 1, 1, 8],
      ['aakash', `Better solution: sort by start, then sweep once. If the next interval starts at or before the current end, extend the end with max(end, next.end), otherwise push the current interval and start a new one. O(n log n) for the sort and O(n) for the sweep.`, 5, 0, 8],
      ['priya', `Edge case: touching intervals like [1,4] and [4,5] should be merged. Use start <= currentEnd, not start < currentEnd. That single character cost me a wrong answer.`, 4, 0, 7],
      ['rahul', `Do not forget the max when extending: [1,10] followed by [2,3] must stay [1,10]. If you just assign end = next.end you will shrink the interval.`, 4, 0, 6],
      ['admin', `Alternative approach: a sweep line over events. Create (start, +1) and (end, -1) events, sort them, and open a merged interval when the counter goes 0 to 1 and close it when it returns to 0. Remember to process starts before ends at equal coordinates so touching intervals stay together.`, 2, 0, 5],
    ],
  },
  'Coin Change': {
    intro: `Let's compare approaches for **Coin Change**: why greedy fails, the DP formulation, and how to avoid common bugs.`,
    comments: [
      ['rahul', `Greedy (always take the biggest coin) is tempting but wrong. Coins {1, 3, 4} and amount 6: greedy gives 4+1+1 = 3 coins, but 3+3 = 2 coins is optimal. Greedy only works for special coin systems.`, 3, 1, 10],
      ['priya', `Brute force recursion: for each amount try every coin and recurse on the remainder. Exponential, around O(n^amount), and it times out quickly because it recomputes the same subproblems.`, 1, 1, 10],
      ['aakash', `Better solution: bottom-up DP. dp[a] = 1 + min(dp[a - c]) over all coins c <= a, with dp[0] = 0. O(amount * n) time and O(amount) space. Initialize unreachable states to amount + 1 rather than INT_MAX so that +1 does not overflow.`, 6, 0, 9],
      ['sneha', `Alternative approach: BFS on amounts. Each level of the BFS is one more coin, so the first time you reach the target amount you have the minimum number of coins. Same complexity as the DP but it can be easier to reason about.`, 3, 0, 8],
      ['admin', `Edge cases: amount = 0 must return 0, and an amount that cannot be formed must return -1 (for example amount 3 with only coins of value 2). Also note that coins can be larger than the amount, so check c <= a.`, 4, 0, 7],
      ['priya', `Top-down memoization works too and is closer to the recurrence: f(a) = 1 + min f(a - c). In Python use lru_cache but watch out for the recursion depth when the amount is 10^4, or just go bottom-up.`, 2, 0, 6],
    ],
  },
  'Trapping Rain Water': {
    intro: `Approaches and insights for **Trapping Rain Water**. It looks scary but it has several clean solutions. Post yours with complexity!`,
    comments: [
      ['rahul', `Brute force: for each bar scan left and right to find the highest wall on each side, then add min(leftMax, rightMax) - height. O(n^2) time, O(1) space, and too slow for n = 2 * 10^5.`, 1, 1, 11],
      ['aakash', `Better solution: precompute prefix max and suffix max arrays, then water at i is min(prefix[i], suffix[i]) - height[i]. O(n) time and O(n) space.`, 4, 0, 10],
      ['priya', `Optimal space: two pointers. Keep leftMax and rightMax and always advance the side with the smaller height, because that side's water level is already determined by its own max. O(n) time, O(1) space.`, 6, 0, 9],
      ['sneha', `Alternative approach: a monotonic stack of decreasing heights. When a taller bar arrives, pop the bottom and compute the water in the layer between the new bar and the new stack top. O(n) time. Harder to get right, but it generalizes to other problems like Largest Rectangle in Histogram.`, 3, 0, 8],
      ['admin', `Edge cases: fewer than 3 bars cannot hold any water, and monotonic increasing or decreasing arrays give 0. Use a 64-bit accumulator in C++ or Java if you ever raise the limits.`, 3, 0, 7],
    ],
  },
};

// Approach threads for the newer demo problems. `age` = days since the thread was posted; the last number of each
// comment is "days after the thread was posted" (the legacy threads above use absolute days-ago instead).
const APPROACHES_MORE = {
  'Contains Duplicate': {
    age: 118,
    intro: `Collecting the ways to solve **Contains Duplicate**. It looks trivial, but it is a nice place to talk about the time/space trade-off. Add your approach with its complexity.`,
    comments: [
      ['sneha', `Brute force: compare every pair with two nested loops. O(n^2) time and O(1) space. It passes the samples, but with n = 10^5 that is 10^10 comparisons, so the hidden tests TLE.`, 2, 1, 1],
      ['vikram_cp', `Better solution: a hash set. Insert each value and return true the first time an insert reports the value was already there. O(n) time, O(n) space.\n\n\`\`\`cpp\nunordered_set<int> seen;\nfor (int x : nums) if (!seen.insert(x).second) return true;\nreturn false;\n\`\`\``, 9, 0, 1],
      ['priya', `Alternative approach: sort the array and compare neighbours. O(n log n) time but only O(1) extra space if you are allowed to modify the input. In an interview, always ask whether mutating the input is fine.`, 6, 0, 2],
      ['kenji_dev', `Tip for C++ contests: \`unordered_set\` can be attacked with anti-hash tests on some judges. If you are worried, sort first, or call \`seen.reserve(n)\` and use a custom hash.`, 5, 0, 4],
      ['meera_nair', `Edge case that confused me: n = 1. There cannot be a duplicate, so the answer is \`false\`. My first version crashed because I accessed nums[1].`, 3, 0, 6],
      ['ananya_gm', `If the values were small (say 0..10^6) you could use a bitset or boolean array and drop the hashing overhead entirely, giving a tight O(n) with a tiny constant. Constraints decide the data structure.`, 7, 0, 9],
    ],
  },
  'Maximum Subarray': {
    age: 104,
    intro: `Let's compile the approaches for **Maximum Subarray**: from the O(n^2) brute force to Kadane and divide and conquer. Please mention complexity and tricky inputs.`,
    comments: [
      ['rahul', `Brute force: for every start index keep a running sum while extending the end, and track the best. O(n^2) time, O(1) space. Fine for n <= 5000, not for 10^5.`, 2, 1, 1],
      ['aakash', `Better solution: Kadane's algorithm. \`cur = max(x, cur + x)\` is the best sum ending here, and the answer is the max of \`cur\` over all positions. O(n) time, O(1) space.\n\n\`\`\`python\nbest = cur = nums[0]\nfor x in nums[1:]:\n    cur = max(x, cur + x)\n    best = max(best, cur)\n\`\`\``, 11, 0, 1],
      ['sneha', `Pitfall: initialising \`best = 0\`. For an all-negative array like [-3, -2, -1] the answer is -1, not 0. Start from the first element.`, 8, 0, 2],
      ['oleg_algo', `Divide and conquer: answer = max(best in left half, best in right half, best crossing the middle). The crossing part is the best suffix of the left half plus the best prefix of the right half. O(n log n). It is slower than Kadane, but the same pattern shows up in segment tree problems where you need to merge (sum, best prefix, best suffix, best).`, 9, 0, 3],
      ['priya', `DP view: dp[i] = max(nums[i], dp[i-1] + nums[i]). Kadane is just this recurrence with the array compressed to one variable. Seeing it as DP helped me solve the "maximum product subarray" follow-up.`, 6, 0, 4],
      ['zara_stack', `Prefix sum view: the answer is max over j of (P[j] - min over i < j of P[i]). Same idea as Best Time to Buy and Sell Stock on the prefix sum array.`, 7, 0, 5],
      ['chen_wei', `If you also need the actual subarray indices, remember the start index whenever you restart (when \`x > cur + x\`) and update the best range when you improve \`best\`.`, 4, 0, 8],
    ],
  },
  'Product of Array Except Self': {
    age: 92,
    intro: `Thread for **Product of Array Except Self**. Division is banned, so what are the options? Share approaches, space optimisations and the zero edge cases.`,
    comments: [
      ['dev_patel', `My first try was total product divided by nums[i]. It breaks as soon as there is a zero (division by zero), and the problem forbids it anyway.`, 2, 1, 1],
      ['rohan_dp', `Brute force: for each i multiply all other elements. O(n^2) time, O(1) extra space. TLE for n = 10^5.`, 2, 1, 1],
      ['priya', `Better solution: prefix and suffix product arrays. \`left[i]\` = product of everything before i, \`right[i]\` = product of everything after i, answer is left[i] * right[i]. O(n) time but O(n) extra space for two arrays.`, 8, 0, 2],
      ['aakash', `Optimal space: store the prefix products directly in the output array, then sweep from the right with one running variable.\n\n\`\`\`cpp\nvector<int> ans(n, 1);\nfor (int i = 1; i < n; i++) ans[i] = ans[i-1] * nums[i-1];\nint suffix = 1;\nfor (int i = n - 1; i >= 0; i--) { ans[i] *= suffix; suffix *= nums[i]; }\n\`\`\`\nO(n) time, O(1) extra space (the output array does not count).`, 12, 0, 2],
      ['vikram_cp', `Zeros case analysis if you do want a counting solution: no zeros means total / x; exactly one zero means only the zero position is non-zero (the product of the rest); two or more zeros means everything is 0. The prefix/suffix method handles all three without special casing.`, 7, 0, 4],
      ['maria_codes', `Edge case: n = 2. The answer is just the two numbers swapped, which is a good sanity test for the loop bounds.`, 4, 0, 6],
      ['kenji_dev', `Overflow note: the statement guarantees every prefix/suffix product fits in 32 bits, so \`int\` is fine here. If that guarantee were dropped you would need a modulus or big integers.`, 5, 0, 8],
    ],
  },
  'Climbing Stairs': {
    age: 128,
    intro: `**Climbing Stairs** is the classic first DP problem. Post your approach from recursion up to matrix exponentiation!`,
    comments: [
      ['sneha', `Plain recursion: ways(n) = ways(n-1) + ways(n-2). It is correct but exponential, O(2^n). n = 45 never finishes because the same subproblems are recomputed over and over.`, 3, 1, 1],
      ['karthik_s', `Memoization fixes it: store results in an array so each ways(k) is computed once. O(n) time, O(n) space (plus recursion depth).`, 5, 0, 2],
      ['priya', `Better solution: bottom-up with two variables, since you only ever need the last two values. O(n) time and O(1) space.\n\n\`\`\`python\na, b = 1, 1\nfor _ in range(2, n + 1):\n    a, b = b, a + b\nreturn b\n\`\`\``, 10, 0, 2],
      ['ananya_gm', `Fun fact: this is the Fibonacci sequence shifted by one. With fast doubling or matrix exponentiation you get O(log n), which matters when n is 10^18 and you are asked for the answer modulo 10^9 + 7.`, 9, 0, 3],
      ['meera_nair', `Why Fibonacci? To reach step n your last move was either a 1-step from n-1 or a 2-step from n-2, and those two cases never overlap. That explanation finally made the recurrence click for me.`, 6, 0, 5],
      ['liam_codes', `Edge case: n = 1 returns 1 and n = 2 returns 2. If you initialise dp[0] = 1 and dp[1] = 1 the loop from 2 works for every n >= 1. Also watch the integer limit: ways(45) = 1836311903 is just below 2^31.`, 5, 0, 7],
    ],
  },
  'Reverse Linked List': {
    age: 110,
    intro: `Approaches for **Reverse Linked List** (array version here, but think in pointers). Iterative vs recursive, and what interviewers ask next.`,
    comments: [
      ['rahul', `Brute force: copy the values into an array, reverse it, and write them back into the nodes. O(n) time but O(n) extra space, and interviewers usually say "now do it in place".`, 2, 1, 1],
      ['aakash', `Better solution: iterative pointer reversal with three pointers. Save \`next\`, point \`cur.next\` at \`prev\`, then advance \`prev\` and \`cur\`. O(n) time, O(1) space.\n\n\`\`\`cpp\nListNode *prev = nullptr, *cur = head;\nwhile (cur) {\n    ListNode* nxt = cur->next;\n    cur->next = prev;\n    prev = cur;\n    cur = nxt;\n}\nreturn prev;\n\`\`\``, 12, 0, 1],
      ['priya', `Recursive version: reverse the rest of the list, then do \`head->next->next = head; head->next = nullptr;\`. Elegant, but it uses O(n) stack space and can overflow for very long lists.`, 7, 0, 3],
      ['fatima_dsa', `Pitfall: forgetting to set the old head's \`next\` to null in the recursive version creates a cycle. Always test with two nodes.`, 6, 0, 4],
      ['zara_stack', `Follow-ups worth practising: reverse a sublist between positions left and right, reverse nodes in k-group, and check whether a list is a palindrome (reverse the second half).`, 8, 0, 6],
      ['sofia_hacks', `Tip: a dummy head node makes many linked list problems easier because you no longer special-case the first node. For plain reversal it is not needed though.`, 3, 0, 8],
    ],
  },
  'Binary Search': {
    age: 140,
    intro: `**Binary Search** looks easy but is famous for off-by-one bugs. Share your template, and the invariant you use.`,
    comments: [
      ['dev_patel', `Linear scan finds the target in O(n). It is correct, but the problem asks for O(log n) and the hidden tests have n = 10^5 with many queries in some versions.`, 1, 2, 1],
      ['vikram_cp', `Better solution: classic binary search on a closed range [lo, hi]. Invariant: if the target exists, it is inside [lo, hi]. Loop while lo <= hi, compute \`mid = lo + (hi - lo) / 2\`, and move to mid + 1 or mid - 1.\n\n\`\`\`cpp\nint lo = 0, hi = n - 1;\nwhile (lo <= hi) {\n    int mid = lo + (hi - lo) / 2;\n    if (nums[mid] == target) return mid;\n    if (nums[mid] < target) lo = mid + 1; else hi = mid - 1;\n}\nreturn -1;\n\`\`\``, 13, 0, 1],
      ['priya', `Edge case: \`(lo + hi) / 2\` can overflow in C++ or Java when both are close to 2^31. Use \`lo + (hi - lo) / 2\`. In Python integers do not overflow, so it is safe there.`, 9, 0, 2],
      ['oleg_algo', `Alternative: half-open interval [lo, hi) with \`while (lo < hi)\`. I prefer this "lower bound" template because it extends naturally to "first index with property P". Whatever template you pick, stick to it, and do not mix.`, 8, 0, 3],
      ['ishaan_k', `Bug I made: writing \`lo = mid\` instead of \`mid + 1\`, which loops forever when lo and hi are adjacent. Always make sure the range shrinks every iteration.`, 6, 0, 5],
      ['alex_kim', `The standard library helps in contests: \`lower_bound\` in C++, \`bisect_left\` in Python. Use them, but make sure you can still write the loop by hand for interviews.`, 7, 0, 7],
    ],
  },
  'Kth Largest Element in an Array': {
    age: 86,
    intro: `Approaches for **Kth Largest Element in an Array**: sorting, heap, quickselect. Which one would you pick in an interview, and why?`,
    comments: [
      ['rahul', `Simplest: sort descending and take index k-1. O(n log n) time. It is accepted here, and it is the baseline answer.`, 4, 0, 1],
      ['aakash', `Better solution: a min-heap of size k. Push every element, pop when the size exceeds k, and the root is the answer. O(n log k) time, O(k) space, and it works on streams.\n\n\`\`\`cpp\npriority_queue<int, vector<int>, greater<int>> pq;\nfor (int x : nums) { pq.push(x); if ((int)pq.size() > k) pq.pop(); }\nreturn pq.top();\n\`\`\``, 11, 0, 1],
      ['ananya_gm', `Quickselect is the O(n) average answer: partition around a random pivot and only recurse into the side that contains position n - k. Worst case O(n^2), so randomise the pivot. \`nth_element\` in C++ does exactly this.`, 12, 0, 2],
      ['chen_wei', `Pitfall with quickselect: arrays with many equal values degrade to O(n^2) with a two-way partition. Use a three-way partition (less / equal / greater) to be safe.`, 8, 0, 3],
      ['sneha', `Edge case: duplicates count. In [3, 2, 3, 1, 2, 4, 5, 5, 6] with k = 4 the answer is 4, because the sorted order is 6, 5, 5, 4. Do not deduplicate first!`, 6, 0, 4],
      ['zara_stack', `Comparing the two: heap is the safest in interviews (deterministic O(n log k), easy to explain), quickselect is the optimal answer when the interviewer asks for linear time. Know both.`, 9, 0, 6],
    ],
  },
  'Top K Frequent Elements': {
    age: 74,
    intro: `**Top K Frequent Elements**: counting is easy, selecting the top k is where approaches differ. Add yours with complexities.`,
    comments: [
      ['liam_codes', `Straightforward: count with a hash map, copy the entries to a vector, sort by frequency descending, take k. O(n + d log d) where d is the number of distinct values.`, 4, 0, 1],
      ['vikram_cp', `Better solution: a min-heap of size k keyed by frequency. O(n + d log k), which is better than sorting when k is small.\n\n\`\`\`python\nfrom collections import Counter\nimport heapq\ncnt = Counter(nums)\nreturn [v for v, _ in heapq.nlargest(k, cnt.items(), key=lambda kv: kv[1])]\n\`\`\``, 10, 0, 1],
      ['ananya_gm', `Optimal: bucket sort by frequency. Frequencies are at most n, so create \`buckets[1..n]\`, put each value in \`buckets[count]\`, and read from the highest bucket down until you have k values. O(n) time and O(n) space.`, 13, 0, 2],
      ['neha_bytes', `Pitfall: in the bucket solution the bucket array must have size n + 1, since a value can appear n times (all elements equal). I got an index out of range on [1,1,1,1].`, 7, 0, 3],
      ['aakash', `\`Counter.most_common(k)\` in Python does the heap work for you and is perfectly fine in an interview if you can explain what it does internally.`, 6, 1, 4],
      ['arjun_r', `Quickselect on the frequency array also works with O(d) average time, but it is more code than the buckets, so I would only use it for the follow-up question.`, 5, 0, 6],
    ],
  },
  'Group Anagrams': {
    age: 66,
    intro: `Discussion thread for **Group Anagrams**. The big question is what to use as the hash key. Show your key and its cost.`,
    comments: [
      ['rahul', `Brute force: compare every pair of words by sorting both and checking equality, then merge groups with a visited array. O(n^2 * L log L), too slow for 10^4 words.`, 2, 1, 1],
      ['priya', `Better solution: use the sorted word as the key of a hash map. All anagrams map to the same key. O(n * L log L) time and O(n * L) space.\n\n\`\`\`python\ngroups = {}\nfor w in words:\n    groups.setdefault("".join(sorted(w)), []).append(w)\n\`\`\``, 10, 0, 1],
      ['kenji_dev', `Alternative key: a 26-length count of the letters, joined into a string like "1#0#0#...". That avoids the sort, giving O(n * L) total, which is the optimal one when words are long.`, 9, 0, 2],
      ['sofia_hacks', `Pitfall: when you build a count key by concatenating digits without a separator, counts of 11 and 1,1 collide ("11"). Use a delimiter or a tuple.`, 8, 0, 3],
      ['meera_nair', `Output ordering confused me at first. This version sorts the words inside each group and the groups themselves, so your map iteration order does not matter. Just make sure you sort before printing.`, 4, 0, 4],
      ['alex_kim', `Another trick: map each letter to a distinct prime and multiply them. Two words are anagrams exactly when the products are equal. It overflows for long words though, so I would not use it beyond a toy problem.`, 5, 1, 6],
    ],
  },
  'Daily Temperatures': {
    age: 58,
    intro: `**Daily Temperatures** is the textbook monotonic stack problem. Post your solution and the invariant of your stack.`,
    comments: [
      ['sneha', `Brute force: for each day scan forward until a warmer temperature appears. O(n^2) worst case, for example a strictly decreasing array, which TLEs for n = 10^5.`, 2, 1, 1],
      ['aakash', `Better solution: monotonic stack of indices with decreasing temperatures. When a warmer day arrives, pop every colder index and set \`ans[idx] = i - idx\`. Every index is pushed and popped once, so O(n) time, O(n) space.\n\n\`\`\`cpp\nstack<int> st;\nfor (int i = 0; i < n; i++) {\n    while (!st.empty() && temps[st.top()] < temps[i]) {\n        ans[st.top()] = i - st.top(); st.pop();\n    }\n    st.push(i);\n}\n\`\`\``, 12, 0, 1],
      ['chen_wei', `Alternative: iterate from the right and jump using the already computed answers. For day i, start at j = i + 1 and while temps[j] <= temps[i], jump j += ans[j]. Amortised O(n) with O(1) extra space (besides the output).`, 9, 0, 2],
      ['maria_codes', `Edge case: equal temperatures are not warmer. Use a strict comparison, otherwise [55, 55, 56] gives the wrong answer for the first day.`, 7, 0, 3],
      ['tanvi_ml', `I stored temperatures on the stack instead of indices and then could not compute the distance. Always push indices, you can look the value up from the array.`, 5, 0, 5],
      ['oleg_algo', `Once you know this pattern, "next greater element", "stock span" and "largest rectangle in a histogram" are all variations. Worth solving the whole family back to back.`, 8, 0, 7],
    ],
  },
  'Course Schedule': {
    age: 48,
    intro: `Let's discuss approaches for **Course Schedule**. It is cycle detection in a directed graph in disguise. BFS (Kahn) vs DFS colouring, and the pitfalls.`,
    comments: [
      ['rohan_dp', `Key insight: you can finish all courses exactly when the prerequisite graph has no directed cycle. Everything else is just how you detect it.`, 6, 0, 1],
      ['aakash', `Better solution: Kahn's algorithm. Compute in-degrees, push all zero in-degree nodes, pop one, decrement its neighbours, and push the ones that reach zero. If you processed all nodes there is no cycle. O(V + E).\n\n\`\`\`cpp\nwhile (!q.empty()) {\n    int u = q.front(); q.pop(); taken++;\n    for (int v : adj[u]) if (--indeg[v] == 0) q.push(v);\n}\nreturn taken == numCourses;\n\`\`\``, 12, 0, 1],
      ['vikram_cp', `DFS with three colours: 0 = unvisited, 1 = on the current path, 2 = finished. Meeting a colour 1 node means a back edge, hence a cycle. O(V + E), but recursion depth can reach V = 2000 which is fine here and risky with larger limits.`, 9, 0, 2],
      ['priya', `Edge direction pitfall: the pair (a, b) means b must come first, so the edge is b -> a. If you reverse it you still detect cycles correctly, but it will break the follow-up (print an ordering).`, 7, 0, 3],
      ['karthik_s', `Duplicate edges would double count the in-degree, but they would also decrement it twice, so Kahn stays correct. Self loops are an immediate cycle. This problem guarantees a != b anyway.`, 4, 0, 5],
      ['zara_stack', `Follow-up: Course Schedule II asks for the actual order. With Kahn you already have it: it is the order in which nodes are popped from the queue.`, 8, 0, 6],
    ],
  },
  'Number of Islands': {
    age: 53,
    intro: `Approaches for **Number of Islands**: flood fill with DFS or BFS, union-find, and the usual grid pitfalls. Share what worked for you.`,
    comments: [
      ['rahul', `Brute force idea: for every land cell, walk outward and collect its island, comparing against all earlier islands. That is far too slow. The key observation is that you only need to count connected components.`, 2, 1, 1],
      ['aakash', `Better solution: scan the grid, and whenever you meet an unvisited '1', increment the counter and flood fill the whole island with DFS (or BFS), marking cells visited. O(rows * cols) time, since each cell is visited once.\n\n\`\`\`cpp\nvoid dfs(vector<string>& g, int r, int c) {\n    if (r < 0 || c < 0 || r >= (int)g.size() || c >= (int)g[0].size() || g[r][c] != '1') return;\n    g[r][c] = '0';\n    dfs(g, r + 1, c); dfs(g, r - 1, c); dfs(g, r, c + 1); dfs(g, r, c - 1);\n}\n\`\`\``, 11, 0, 1],
      ['oleg_algo', `Recursion depth warning: a 300 x 300 grid of land can recurse 90000 levels deep in DFS, which overflows the stack in Python and sometimes in C++. Use BFS with a queue or an explicit stack for big grids.`, 9, 0, 2],
      ['sofia_hacks', `Pitfall: forgetting that diagonals do not connect land. Only the four directions up, down, left and right count.`, 6, 0, 3],
      ['chen_wei', `Alternative: union-find. Union every land cell with its right and bottom land neighbours, then count the roots. About O(n * alpha(n)), and it shines when cells are added over time (Number of Islands II).`, 8, 0, 4],
      ['priya', `Edge case: an empty grid or a grid of all water should return 0, and a single land cell returns 1. Also remember to either copy the grid or use a separate visited array if you must not modify the input.`, 5, 0, 6],
    ],
  },
  'Edit Distance': {
    age: 38,
    intro: `**Edit Distance** (Levenshtein distance) is a staple for DP practice and interviews at Google-style companies. Let's collect the recurrence, optimisations and traps.`,
    comments: [
      ['rahul', `Brute force: recursion over the two strings, trying insert, delete and replace at the first mismatch. That is O(3^max(m, n)) time. It dies on strings of length 20.`, 2, 1, 1],
      ['ananya_gm', `Better solution: dp[i][j] = edit distance between the first i chars of a and the first j chars of b. If a[i-1] == b[j-1] then dp[i-1][j-1], otherwise 1 + min(replace dp[i-1][j-1], delete dp[i-1][j], insert dp[i][j-1]). Base cases dp[i][0] = i and dp[0][j] = j. O(m * n) time and space.`, 14, 0, 1],
      ['oleg_algo', `Space optimisation: row i only depends on row i-1, so keep two rows (or one row plus a saved diagonal value). O(min(m, n)) extra space if you iterate over the shorter string in the inner loop.`, 11, 0, 2],
      ['sofia_hacks', `Pitfall: forgetting the base rows. Without dp[i][0] = i the answer for ("abc", "") would be 0.`, 6, 0, 3],
      ['vikram_cp', `To recover the actual operations, walk back from dp[m][n] choosing the predecessor that explains the value. That is how diff tools work, and a likely follow-up question.`, 8, 0, 4],
      ['kenji_dev', `Memoised top-down is also fine for lengths up to 500:\n\n\`\`\`python\n@lru_cache(None)\ndef f(i, j):\n    if i == len(a): return len(b) - j\n    if j == len(b): return len(a) - i\n    if a[i] == b[j]: return f(i + 1, j + 1)\n    return 1 + min(f(i + 1, j + 1), f(i + 1, j), f(i, j + 1))\n\`\`\`\nRaise the recursion limit in Python though.`, 7, 0, 6],
      ['alex_kim', `Related problems worth doing next: Longest Common Subsequence, Distinct Subsequences, Delete Operation for Two Strings. They share the same two-string DP table shape.`, 9, 0, 8],
    ],
  },
};

const GENERAL_DISCUSSIONS = [
  {
    title: 'How do you stay consistent with DSA practice?',
    content: `I keep starting strong and then dropping off after two weeks. What routines have worked for you? I am trying one problem a day plus one contest a week, but I would love to hear what the streak holders do.`,
    tags: ['general', 'career'], author: 'sneha', days: 12, up: 4, down: 0, pinned: false,
    comments: [
      ['aakash', `Fixed time slot. I do 45 minutes every morning before anything else and never negotiate with myself. The streak counter on the profile page helps as well.`, 4, 0, 11],
      ['priya', `Mix difficulties. Doing only hard problems burned me out. Now I do one easy or medium daily and one hard on weekends.`, 3, 0, 10],
      ['rahul', `Revise old problems too. Re-solving something you failed a month ago is more valuable than a new random problem.`, 2, 0, 10],
    ],
  },
  {
    title: 'Roadmap: DSA in 90 days for placements',
    content: `Sharing the plan that worked for my batch.\n\nWeeks 1-2: arrays, strings, hashing.\nWeeks 3-4: two pointers, sliding window, binary search.\nWeeks 5-6: stacks, queues, linked lists, trees.\nWeeks 7-9: graphs, DP basics.\nWeeks 10-12: mock contests and revision.\n\nSolve at least 3 problems per topic before moving on. Feedback welcome.`,
    tags: ['general', 'roadmap', 'career'], author: 'aakash', days: 20, up: 4, down: 0, pinned: false,
    comments: [
      ['priya', `Great plan. I would move sliding window earlier, it shows up constantly in interviews.`, 3, 0, 19],
      ['sneha', `Thank you for this! Starting week 1 today.`, 2, 0, 19],
    ],
  },
  {
    title: 'Python vs C++ for competitive programming?',
    content: `I know both languages. C++ is faster to run but Python is faster to write. Which one do you use in contests, and have you hit time limits because of Python?`,
    tags: ['general', 'python', 'cpp'], author: 'rahul', days: 5, up: 3, down: 1, pinned: false,
    comments: [
      ['aakash', `C++ for anything with n >= 10^5 and nested loops. Python for quick prototyping and for the first two easy problems.`, 3, 0, 4],
      ['priya', `Python is fine for most interview-style problems. Just avoid deep recursion and use sys.stdin for fast input.`, 2, 1, 4],
    ],
  },
  {
    // Mentions a problem title but is NOT linked to a problem (no problem field)
    title: 'Stuck on Two Sum - why does my O(n^2) solution TLE?',
    content: `My nested-loop solution for Two Sum passes the samples but times out on the hidden tests. Is the intended solution really different, or is my code just slow? Hints without full solutions please!`,
    tags: ['help', 'array'], author: 'sneha', days: 3, up: 1, down: 0, pinned: false,
    comments: [
      ['priya', `With n up to 10^5, n^2 is 10^10 operations, far beyond what fits in the time limit. Think about what you can remember while scanning once.`, 2, 0, 3],
      ['aakash', `Try the Smart Hint button in the editor, it nudges you towards the hash map idea without spoiling it.`, 1, 0, 2],
    ],
  },
];

// More community posts. comment tuple: [authorKey, text, upvotes, downvotes, daysAgo (absolute)]
const GENERAL_MORE = [
  {
    title: 'Community guidelines - please read before posting',
    content: `## Welcome to the CodeThrone community\n\nA few simple rules keep this place useful for everybody:\n\n1. **Be kind.** Critique code, never people.\n2. **No full solutions to active contests** until the contest has ended.\n3. **Use the approach threads** on each problem page for spoilers; use the title only for the problem name.\n4. **Format your code** with fenced blocks, and say which language it is.\n5. **Search first.** Many questions already have an answer.\n\nReport anything that breaks these rules to the moderators. Happy coding!`,
    tags: ['announcement', 'community', 'rules'], author: 'admin', days: 170, up: 14, down: 0, pinned: true,
    comments: [
      ['ananya_gm', `Great summary. Could we add a note about not posting contest solutions in chat rooms either, until the contest ends?`, 9, 0, 169],
      ['admin', `Good point, added to the rules for chat as well. Thanks!`, 6, 0, 169],
      ['meera_nair', `New here and this made it very clear how the community works. Thank you!`, 5, 0, 120],
    ],
  },
  {
    title: 'Amazon SDE-1 interview experience (on-campus, 4 rounds)',
    content: `Sharing my experience from this season. I got the offer, so I hope this helps someone.\n\n## Online assessment\n- 2 coding questions in 90 minutes (a **sliding window** medium and a **graph BFS** medium)\n- Work-style simulation + debugging section\n\n## Technical round 1 (60 min)\n- *Group Anagrams* followed by a follow-up on handling unicode\n- Discussed time/space trade-offs for ~10 minutes\n\n## Technical round 2\n- *Number of Islands*, then "what if the grid does not fit in memory?"\n- Leadership principles: "Tell me about a time you disagreed with your team"\n\n## Bar raiser\nA design-ish question: design a parking lot, with classes and interfaces. They care a lot about **how you communicate**.\n\n### Tips\n- Think aloud, always.\n- Prepare 5-6 STAR stories that can be reused for several principles.`,
    tags: ['interview', 'amazon', 'career'], author: 'vikram_cp', days: 97, up: 17, down: 0, pinned: false,
    comments: [
      ['aakash', `Congratulations! Did they ask you to write the code on a shared doc or in an online IDE?`, 3, 0, 96],
      ['vikram_cp', `A shared online editor, no autocomplete, no running the code. They checked dry runs on the sample inputs.`, 4, 0, 96],
      ['priya', `The unicode follow-up on Group Anagrams is interesting. I would use a hash map of code point counts instead of a fixed 26-array. Thanks for sharing the leadership principle tips.`, 5, 0, 95],
      ['sneha', `This is so helpful. How many problems did you solve before the OA to feel ready?`, 2, 0, 94],
      ['vikram_cp', `About 250 across all topics, but the last 60 were timed, 30 minutes each, to simulate the pressure.`, 6, 0, 94],
      ['dev_patel', `Bookmarked. The bar raiser part is what scares me most.`, 2, 0, 92],
      ['karthik_s', `Same experience at my campus drive. The STAR tip is gold, I reused one story for three different questions.`, 4, 0, 90],
    ],
  },
  {
    title: 'Google L3 phone screen + onsite: what I learned in 3 months of prep',
    content: `Long post, but I wanted to document the process.\n\n**Timeline**\n- Month 1: fundamentals (arrays, strings, hashing, recursion)\n- Month 2: graphs, DP, heaps, tries\n- Month 3: mock interviews twice a week, system design basics\n\n**Phone screen**: one problem, 45 minutes. *Course Schedule* with a twist: return the order, then detect which courses are in cycles.\n\n**Onsite** (4 rounds)\n1. Edit-distance style DP, then reconstruct the operations\n2. Graph problem with weights and a priority queue\n3. Behavioural "Googliness"\n4. Design a rate limiter\n\nThe thing that helped most was explaining the *brute force first*, then improving step by step. Interviewers want to see how you think.`,
    tags: ['interview', 'google', 'career'], author: 'ananya_gm', days: 63, up: 21, down: 0, pinned: false,
    comments: [
      ['oleg_algo', `Reconstructing the operations from the DP table is such a classic follow-up. Walk back from dp[m][n] and choose the predecessor that explains the value.`, 8, 0, 62],
      ['kenji_dev', `Rate limiter is a favourite. Token bucket vs sliding window log vs sliding window counter, and discuss the distributed case with Redis.`, 7, 0, 62],
      ['zara_stack', `Congratulations!! Did you use any specific resource for system design? I am stuck on where to start.`, 3, 0, 61],
      ['ananya_gm', `Start with the basics: load balancers, caches, queues, sharding. Then practise on 5-6 classic designs: URL shortener, chat, news feed, rate limiter, notification service.`, 9, 0, 61],
      ['arjun_r', `The "brute force first" advice is underrated. I used to jump straight to the optimal solution and then got stuck explaining why it works.`, 6, 0, 60],
      ['maria_codes', `Thank you for the timeline. I am going to copy this structure for my own prep.`, 3, 0, 58],
      ['rohan_dp', `How many hours a day did you study during the three months?`, 2, 0, 57],
      ['ananya_gm', `About 2.5 hours on weekdays and 5 on weekends, with a full rest day every second week. Consistency beat intensity.`, 7, 0, 57],
    ],
  },
  {
    title: 'OA patterns I keep seeing in 2026 hiring drives (Indian product companies)',
    content: `After attempting online assessments for several companies this season, these patterns keep repeating.\n\n| Pattern | Frequency | Example |\n|---|---|---|\n| Sliding window / two pointers | very high | longest substring with k distinct |\n| Hash map + prefix sum | high | subarray sum equals k |\n| Greedy + sorting | high | merge intervals, meeting rooms |\n| BFS / DFS on grids | medium | number of islands |\n| DP (1D) | medium | coin change, climbing stairs |\n| Heap / top-k | medium | k-th largest |\n\n**Time per question:** about 25-30 minutes. Do not get stuck, skip and come back.\n\nAlso expect 1 SQL or CS fundamentals MCQ block. Practise the **Rapid Fire** mode here for that, it is surprisingly close to the real thing.`,
    tags: ['interview', 'oa', 'career', 'roadmap'], author: 'neha_bytes', days: 41, up: 13, down: 0, pinned: false,
    comments: [
      ['priya', `The table is very handy. I would add "binary search on the answer" to the high frequency list, it showed up in 3 of my OAs.`, 7, 0, 40],
      ['rahul', `Totally agree on skipping stuck questions. I lost a whole test once by spending 50 minutes on question 1.`, 5, 0, 40],
      ['ishaan_k', `Rapid Fire really helped with the CS fundamentals MCQs. The time pressure feels similar.`, 4, 0, 39],
      ['sneha', `Which companies did you attempt? Asking so I can prepare for the same ones.`, 1, 0, 38],
      ['neha_bytes', `Mostly mid-size product companies and a couple of unicorns. The pattern is similar across them though.`, 3, 0, 38],
    ],
  },
  {
    title: 'Hit 2000 rating today! Here is what changed for me',
    content: `Crossed **2000** in contest rating after Weekly Contest #45. A year ago I was stuck at 1400 and could barely solve problem B.\n\n### What actually moved the needle\n1. **Virtual contests** on weekends: simulate the full 90 minutes, then upsolve every problem.\n2. **Upsolving > new problems.** I wrote a short note for every problem I could not solve in contest.\n3. **Stopped grinding easy problems** after 1500. Focus on the 1700-2100 band.\n4. **Sleep.** Seriously. My rating jumped after I stopped coding at 3 AM.\n\nNext goal: 2200. Thank you all for the encouragement in the chat!`,
    tags: ['show-and-tell', 'contest', 'milestone'], author: 'alex_kim', days: 13, up: 19, down: 0, pinned: false,
    comments: [
      ['ananya_gm', `Congratulations! The upsolving point is the most important one. Most people skip it.`, 8, 0, 12],
      ['vikram_cp', `Well deserved, I watched your rating climb contest by contest. Keep going!`, 6, 0, 12],
      ['aakash', `Inspiring. I am at 1685 and this gives me a plan for the next few months.`, 5, 0, 12],
      ['kenji_dev', `How do you decide which problems to upsolve first when you fail several in a contest?`, 3, 0, 11],
      ['alex_kim', `I start with the problem that was closest to being solved, then the one with the highest solve count. Hard problems with 2 solves can wait.`, 6, 0, 11],
      ['meera_nair', `Reading this made my day. Starting my first virtual contest tomorrow.`, 4, 0, 10],
      ['maria_codes', `Congrats! And yes, sleep is a real performance hack.`, 5, 0, 10],
      ['rohan_dp', `Do you write your notes in a doc or on paper? I have been looking for a good system.`, 2, 0, 9],
      ['alex_kim', `A plain markdown file per problem with 3 lines: what the key idea was, what I missed, and what the trigger words were.`, 5, 0, 9],
    ],
  },
  {
    title: 'Weekly Contest #45 - editorial and discussion',
    content: `Thanks to everyone who participated! Here is a short summary of the intended solutions.\n\n## A - Warm-up\nSimple counting with a hash map. Many solved it in under 5 minutes.\n\n## B - Climbing the ladder\nDP with two states. The trick is noticing that only the last two values matter.\n\n## C - Course Planning\nTopological sort. Several contestants lost time to a wrong edge direction.\n\n## D - Hard\nDP on strings with a clever optimisation. Only a handful solved it.\n\nPost your own approaches below, and tell us which problem you enjoyed the most.`,
    tags: ['contest', 'editorial', 'weekly-contest'], author: 'admin', days: 12, up: 11, down: 0, pinned: false,
    comments: [
      ['ananya_gm', `Problem D was brilliant. The key insight was that the transition only depends on the previous row, so the memory drops to O(n).`, 8, 0, 11],
      ['oleg_algo', `For C I used DFS with colours and lost 10 minutes on a stack overflow in Python. Kahn would have been safer.`, 5, 0, 11],
      ['neha_bytes', `Is it just me or was B easier than A? Solved B in 6 minutes.`, 3, 1, 11],
      ['liam_codes', `A had tricky constraints, I got a Time Limit Exceeded using a vector instead of an unordered map.`, 3, 0, 10],
      ['fatima_dsa', `Thanks for the editorial! Love the quick turnaround.`, 4, 0, 10],
      ['admin', `Glad it helps. The next contest is in a few days, check the Contest page for the schedule.`, 3, 0, 10],
    ],
  },
  {
    title: 'Is Python fast enough for the contest problems here?',
    content: `I mainly use Python and I keep getting **Time Limit Exceeded** on the larger inputs. Do I need to switch to C++, or can I optimise?\n\nMy current template reads input with \`input()\` in a loop.`,
    tags: ['help', 'python', 'performance'], author: 'tanvi_ml', days: 36, up: 4, down: 0, pinned: false,
    comments: [
      ['priya', `Switch to \`sys.stdin.read().split()\` for reading, it is often 5-10x faster than repeated input() calls. That alone fixes many TLEs.`, 8, 0, 35],
      ['kenji_dev', `Avoid recursion for depths above ~1000, convert to iterative or use \`sys.setrecursionlimit\` with a thread that has a bigger stack.`, 6, 0, 35],
      ['aakash', `For tight limits I use PyPy-style tricks: local variable lookups in hot loops, list comprehensions instead of append in loops, and heapq/bisect from the standard library.`, 5, 0, 34],
      ['rahul', `And if the algorithm is O(n^2) for n = 10^5, no language will save you. Check the complexity first.`, 7, 0, 34],
      ['tanvi_ml', `Switched to sys.stdin.read() and two of my TLEs are gone. Thank you!`, 4, 0, 33],
    ],
  },
  {
    title: 'Beginner roadmap: from zero to your first 100 problems',
    content: `This is the order I wish somebody had given me.\n\n## Phase 1: Basics (weeks 1-3)\n- Loops, conditions, functions in **one** language (pick C++ or Python)\n- Arrays and strings: *Two Sum*, *Contains Duplicate*, *Valid Parentheses*\n\n## Phase 2: Core patterns (weeks 4-8)\n- Hashing, two pointers, sliding window, prefix sums\n- Sorting and binary search: *Binary Search*, *Merge Intervals*\n\n## Phase 3: Data structures (weeks 9-12)\n- Stacks, queues, linked lists, trees, heaps\n- *Daily Temperatures*, *Reverse Linked List*, *Kth Largest Element*\n\n## Phase 4: Algorithms (weeks 13-20)\n- Recursion, backtracking, graphs (BFS/DFS), DP\n- *Number of Islands*, *Course Schedule*, *Coin Change*, *Edit Distance*\n\n**Rule of thumb:** after each problem, write down the pattern in one sentence.`,
    tags: ['roadmap', 'beginners', 'study-plan'], author: 'aakash', days: 88, up: 24, down: 0, pinned: true,
    comments: [
      ['meera_nair', `Exactly what I needed. I am in phase 1 and the list of problems per phase makes it concrete.`, 7, 0, 87],
      ['dev_patel', `How many problems per day do you recommend in phase 1?`, 3, 0, 86],
      ['aakash', `Two a day is plenty. Quality over quantity: re-solve yesterday's problems from memory first.`, 6, 0, 86],
      ['priya', `Spaced repetition for problems is underrated. I revisit anything I failed after 3 days, 2 weeks, and a month.`, 8, 0, 85],
      ['sneha', `I would add a mini phase for complexity analysis. Understanding O(n log n) vs O(n^2) early saves a lot of confusion.`, 5, 0, 84],
      ['vikram_cp', `Solid roadmap. For phase 4 add union-find and tries, they appear often in interviews.`, 6, 0, 80],
      ['karthik_s', `Pinned and followed. 60 problems done so far.`, 4, 0, 40],
    ],
  },
  {
    title: 'Best free resources for learning graphs and dynamic programming?',
    content: `I understand arrays and hashing but graphs and DP still feel like magic. What resources (videos, books, blogs) helped you finally understand them?\n\nBonus points for resources with *problem sets in increasing difficulty*.`,
    tags: ['resources', 'graphs', 'dp', 'help'], author: 'ishaan_k', days: 52, up: 9, down: 0, pinned: false,
    comments: [
      ['oleg_algo', `For graphs: implement BFS and DFS from scratch five times in different forms (grid, adjacency list, implicit graph) before reading anything else.`, 8, 0, 51],
      ['ananya_gm', `DP: always write the recurrence in words first. "dp[i][j] means ..." If you cannot say it in one sentence, you are not ready to code it.`, 12, 0, 51],
      ['chen_wei', `The Competitive Programmer's Handbook (free PDF) is concise and has excellent DP and graph chapters.`, 9, 0, 50],
      ['rohan_dp', `I recommend doing DP by category: 1D (climbing stairs, house robber), 2D grid, two strings (edit distance, LCS), knapsack, and then intervals. One category per week.`, 10, 0, 50],
      ['sofia_hacks', `Visualising helps a lot. I draw the DP table by hand for tiny inputs and trace the transitions.`, 6, 0, 49],
      ['ishaan_k', `This is gold, thank you all. Starting with the handbook tonight.`, 3, 0, 48],
    ],
  },
  {
    title: 'How to handle burnout while grinding for placements?',
    content: `I have been solving problems for 8 months and lately even opening the editor makes me anxious. My placement season is in 2 months. Any advice from people who went through the same?`,
    tags: ['career', 'wellbeing', 'general'], author: 'karthik_s', days: 29, up: 12, down: 0, pinned: false,
    comments: [
      ['priya', `Take 2-3 days completely off. Your brain consolidates knowledge while you rest. I came back after a break and solved problems that were impossible the week before.`, 11, 0, 28],
      ['vikram_cp', `Switch the format. Do one contest or a Rapid Fire game instead of silent grinding. Competing is more fun than solitary practice.`, 8, 0, 28],
      ['maria_codes', `Reduce the daily target to one problem for a week. A tiny win each day rebuilds the habit without the pressure.`, 7, 0, 27],
      ['zara_stack', `Also talk to people. Join the chat rooms here, study with a friend, explain solutions out loud. It makes the whole thing less lonely.`, 9, 0, 27],
      ['karthik_s', `Thank you all, this means a lot. Taking the weekend off and joining a study group on Monday.`, 6, 0, 26],
    ],
  },
  {
    title: 'Feedback: add a dark-mode toggle to the code editor settings',
    content: `Love the new editor! One request: a theme switcher inside the editor settings (monokai, github, dracula) that remembers my choice. Right now I need to change it every time.`,
    tags: ['feedback', 'feature-request', 'editor'], author: 'zara_stack', days: 22, up: 8, down: 0, pinned: false,
    comments: [
      ['admin', `Thanks for the suggestion. The editor theme is stored in your profile preferences, so it should persist across sessions. We will look into why it does not for you.`, 5, 0, 21],
      ['kenji_dev', `Seconded. A font-size slider would be great too.`, 4, 0, 21],
      ['liam_codes', `Also +1 for vim keybindings, but I know that is a bigger ask.`, 3, 0, 20],
      ['zara_stack', `Update: clearing the browser storage fixed the persistence issue. Maybe worth a note in the FAQ.`, 3, 0, 18],
    ],
  },
  {
    title: 'Bug: Run output shows stale result after switching language',
    content: `Steps to reproduce:\n\n1. Open *Two Sum*, run the C++ template with the sample input\n2. Switch the language to Python\n3. Press **Run** again\n\n**Expected:** the console shows the Python result.\n**Actual:** the console briefly shows the previous C++ output before updating.\n\nBrowser: Chrome 140, Windows 11. Not blocking, but confusing for beginners.`,
    tags: ['bug', 'feedback', 'editor'], author: 'liam_codes', days: 18, up: 6, down: 0, pinned: false,
    comments: [
      ['admin', `Thanks for the detailed report, we can reproduce it. Tracking it internally.`, 4, 0, 17],
      ['arjun_r', `Seeing the same on Firefox. It only happens if you click Run very quickly after switching.`, 3, 0, 17],
      ['sofia_hacks', `Workaround: clear the console with the trash icon before pressing Run.`, 2, 0, 16],
    ],
  },
  {
    title: 'Study group: DSA in 12 weeks, starting this Monday (open to all)',
    content: `Forming a small study group to follow the *Beginner roadmap* pinned above.\n\n**Format**\n- Daily check-in thread (post what you solved)\n- Weekly mock contest on Saturday\n- Sunday retrospective in the **DSA Discussion** chat room\n\nAll levels welcome. Reply with your timezone and target role so we can pair people up.`,
    tags: ['study-plan', 'community', 'general'], author: 'rohan_dp', days: 24, up: 10, down: 0, pinned: false,
    comments: [
      ['meera_nair', `Count me in! IST timezone, preparing for service-based and product company interviews.`, 3, 0, 23],
      ['dev_patel', `Joining. IST as well, targeting placements next year.`, 3, 0, 23],
      ['tanvi_ml', `Me too. I can help with Python questions.`, 3, 0, 22],
      ['maria_codes', `CET timezone here, aiming for a backend role. Happy to do evening sessions.`, 3, 0, 22],
      ['sneha', `Already part of it, the weekly mock contest on Saturday is a great push.`, 4, 0, 15],
      ['rohan_dp', `We are 14 people now. I will create a pinned check-in thread soon.`, 5, 0, 22],
    ],
  },
  {
    title: 'System design vs DSA: how much time should a fresher spend on each?',
    content: `For entry level roles, my understanding is DSA is 80% and basics of system design 20%. Is that still true in 2026, or are companies asking more design questions even for freshers?`,
    tags: ['interview', 'system-design', 'career'], author: 'arjun_r', days: 33, up: 7, down: 0, pinned: false,
    comments: [
      ['kenji_dev', `For freshers it is mostly DSA plus a short "design a class" or LLD discussion. HLD is rare below 2 years of experience.`, 8, 0, 32],
      ['ananya_gm', `Learn the vocabulary though (cache, queue, shard, replica). Even a basic conversation about scaling a simple service goes a long way.`, 9, 0, 32],
      ['vikram_cp', `The 80/20 split matches my experience. Spend extra time on OOP basics and writing clean code.`, 6, 0, 31],
      ['alex_kim', `Rapid Fire has a System Design question category, good for revising the terminology quickly.`, 4, 0, 30],
    ],
  },
  {
    title: 'Contest etiquette: please do not share solutions in chat during live contests',
    content: `Reminder for everybody: during a live contest, do not discuss problems or post hints in the chat rooms. It spoils the fun for the participants and it makes the standings meaningless.\n\nWait until the contest has **ended** and the editorial thread is up. Violations may lead to a ban from rated contests.`,
    tags: ['contest', 'rules', 'announcement'], author: 'admin', days: 80, up: 15, down: 0, pinned: false,
    comments: [
      ['ananya_gm', `Fully agree. Integrity is what makes ratings meaningful.`, 10, 0, 79],
      ['oleg_algo', `Could we get a message in the chat when a contest starts as a reminder?`, 5, 0, 78],
      ['admin', `Good idea, we will add an automatic reminder in the Contest Lounge room.`, 6, 0, 78],
    ],
  },
  {
    title: 'Tips for the Rapid Fire game: how I climbed to 1800+',
    content: `Rapid Fire rewards **speed and accuracy**. Wrong answers cost half a point, so guessing blindly hurts.\n\nMy approach:\n- Skip questions you are less than 60% sure about\n- Revise complexity tables (sorting, heaps, BST) the day before\n- Aptitude questions are quick wins, answer them first\n- Warm up with 2 practice games before ranked ones\n\nWhat are your strategies?`,
    tags: ['rapid-fire', 'show-and-tell', 'tips'], author: 'fatima_dsa', days: 27, up: 9, down: 0, pinned: false,
    comments: [
      ['alex_kim', `The skip rule is key. A skipped question costs nothing, a wrong one costs half a point.`, 7, 0, 26],
      ['chen_wei', `I memorise the common complexities and typical CAP theorem and caching questions. They repeat a lot.`, 5, 0, 26],
      ['maria_codes', `Also keep an eye on the timer, I lose points by overthinking one question.`, 3, 0, 25],
      ['neha_bytes', `Thanks, going to try the warm-up games tonight.`, 2, 0, 25],
    ],
  },
  {
    title: 'Which language should I pick for interviews: C++, Java or Python?',
    content: `I know a bit of everything. Which language gives the best trade-off between speed of writing and expressiveness in a 45 minute interview?\n\nMy current thinking:\n- **Python**: shortest code, fast to write, but watch recursion depth\n- **C++**: STL is amazing, but verbose\n- **Java**: familiar for many companies, but wordy`,
    tags: ['interview', 'languages', 'general'], author: 'dev_patel', days: 58, up: 8, down: 1, pinned: false,
    comments: [
      ['priya', `Python for interviews, hands down. You can write a hash map solution in 5 lines and spend the time explaining.`, 8, 0, 57],
      ['rahul', `C++ if you also do contests. The STL (priority_queue, set, lower_bound) is perfect.`, 6, 0, 57],
      ['kenji_dev', `Use the language you are most fluent in. Switching just before an interview is a recipe for syntax bugs.`, 10, 0, 56],
      ['oleg_algo', `Interviewers care about the algorithm, not the language. Pick one and learn its standard library very well.`, 7, 0, 56],
      ['dev_patel', `Thanks all! Going with Python and learning collections and heapq properly.`, 3, 0, 55],
    ],
  },
  {
    title: 'My first Accepted on a Hard problem: Edit Distance',
    content: `It took 3 days, a lot of paper and two wrong DP formulations, but *Edit Distance* is finally **Accepted**.\n\nWhat clicked: instead of thinking about the strings, I wrote what \`dp[i][j]\` means and checked the three operations as moves on the grid (diagonal = replace/match, up = delete, left = insert).\n\nIf you are scared of Hard problems, this might be a good first one to try.`,
    tags: ['show-and-tell', 'dp', 'milestone'], author: 'karthik_s', days: 9, up: 14, down: 0, pinned: false,
    comments: [
      ['ananya_gm', `Great job! The grid move interpretation is the best way to remember it.`, 8, 0, 8],
      ['vikram_cp', `Congratulations on the first Hard! Try Longest Common Subsequence next, it is the same table shape.`, 6, 0, 8],
      ['rohan_dp', `Welcome to the DP club.`, 4, 0, 8],
      ['sneha', `This motivates me so much. I will try it tonight.`, 3, 0, 7],
      ['karthik_s', `Thank you everyone! Starting LCS tomorrow.`, 4, 0, 7],
    ],
  },
  {
    title: 'Hiring drive: campus ambassador and community moderator openings',
    content: `We are looking for passionate community members to become **moderators** and **campus ambassadors**.\n\n### Responsibilities\n- Welcome new members and answer common questions\n- Help moderate discussions and report issues\n- Organise a study group or mini-contest at your college\n\n### Perks\n- Special badge on your profile\n- Bonus coins for the Redeem store\n- Letter of recommendation after 3 months\n\nReply here or message the admins to apply.`,
    tags: ['announcement', 'community', 'opportunity'], author: 'admin', days: 45, up: 12, down: 0, pinned: false,
    comments: [
      ['aakash', `Applied! Happy to organise a mini-contest at IIT Bombay.`, 5, 0, 44],
      ['karthik_s', `Is this open to first-year students?`, 2, 0, 44],
      ['admin', `Yes, anybody with a good standing in the community can apply.`, 4, 0, 43],
      ['fatima_dsa', `Would love to help moderate. Posting my application soon.`, 3, 0, 42],
    ],
  },
  {
    title: 'Prefix sums and hash maps: a pattern that unlocks 20 problems',
    content: `A pattern worth memorising:\n\n> If \`prefix[j] - prefix[i] == k\`, then the subarray \`(i, j]\` sums to k.\n\nSo while scanning, keep a hash map of **how many times each prefix sum has appeared** and look up \`prefix - k\`.\n\n\`\`\`python\ndef subarray_sum(nums, k):\n    count = {0: 1}\n    prefix = ans = 0\n    for x in nums:\n        prefix += x\n        ans += count.get(prefix - k, 0)\n        count[prefix] = count.get(prefix, 0) + 1\n    return ans\n\`\`\`\n\nProblems that fall to the same idea: subarray sum equals k, continuous subarray sum, longest subarray with equal 0s and 1s, count of nice subarrays.`,
    tags: ['patterns', 'hash-table', 'show-and-tell'], author: 'chen_wei', days: 71, up: 18, down: 0, pinned: false,
    comments: [
      ['ananya_gm', `Nice write-up. Do not forget the \`{0: 1}\` initialisation, it handles subarrays starting at index 0.`, 9, 0, 70],
      ['priya', `This pattern is also behind "Maximum Subarray" in the prefix-minimum formulation.`, 6, 0, 70],
      ['zara_stack', `Saved. The equal 0s and 1s trick (map 0 to -1) is the one that surprised me.`, 5, 0, 69],
      ['sofia_hacks', `Thanks! Worked example would help, but the snippet is very clear.`, 3, 0, 68],
    ],
  },
  {
    title: 'How I use the Smart Hints feature without spoiling myself',
    content: `Smart Hints is excellent, but it is easy to overuse. My rules:\n\n1. Spend **20 minutes** on your own first\n2. Request only the *first* hint, then try again for 10 minutes\n3. After solving, ask for the optimal approach and compare\n\nI noticed my solve rate improved because I now learn the *pattern* behind every hint.`,
    tags: ['tips', 'hints', 'show-and-tell'], author: 'sofia_hacks', days: 19, up: 10, down: 0, pinned: false,
    comments: [
      ['sneha', `Great discipline. I tend to open the hint after 3 minutes and regret it.`, 4, 0, 18],
      ['meera_nair', `The first hint is usually enough to unblock me. Thanks for the structure!`, 4, 0, 18],
      ['admin', `Love this. We are planning more hint levels in the future.`, 5, 0, 17],
    ],
  },
  {
    title: 'Meetup idea: online mock interview night every Friday',
    content: `Anyone interested in doing peer mock interviews on Fridays? 45 minutes per person: one coding question, one behavioural, then feedback.\n\nPost your availability and I will create pairs. I can start next week.`,
    tags: ['interview', 'community', 'study-plan'], author: 'maria_codes', days: 15, up: 9, down: 0, pinned: false,
    comments: [
      ['zara_stack', `Yes please! UK evenings work for me.`, 3, 0, 14],
      ['alex_kim', `I can do Friday mornings UTC. Happy to be an interviewer or interviewee.`, 3, 0, 14],
      ['fatima_dsa', `Count me in, and thanks for organising.`, 2, 0, 13],
      ['liam_codes', `Great idea. Using the Interview Prep chat room to coordinate would be easiest.`, 4, 0, 13],
      ['maria_codes', `Created the schedule, see you in the Interview Prep room.`, 5, 0, 12],
    ],
  },
];

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------
const buildFromTemplate = (tpl, body) => tpl.code.replace('%%BODY%%', body);

function buildProblemDoc(p, adminId) {
  const langs = ['cpp', 'java', 'python', 'c'];
  const codeTemplates = {};
  const functionSignature = {};
  for (const l of langs) {
    codeTemplates[l] = buildFromTemplate(p[l], p[l].stub);
    functionSignature[l] = p[l].sig;
  }
  const referenceSolution = ['cpp', 'python']
    .filter((l) => p[l].sol)
    .map((l) => ({ language: l, completeCode: buildFromTemplate(p[l], p[l].sol) }));
  return {
    serialNumber: p.serialNumber,
    title: p.title,
    description: p.description,
    difficulty: p.difficulty,
    tags: p.tags,
    companies: p.companies,
    constraints: p.constraints,
    examples: p.examples,
    testCases: p.tests.map(([input, output, isPublic], i) => ({
      input, output, isPublic, explanation: isPublic ? (p.examples[i]?.explanation || '') : '',
    })),
    referenceSolution,
    codeTemplates,
    functionSignature,
    timeLimit: 2000,
    memoryLimit: 256,
    editorial: { written: p.editorial },
    // Keep the three counters consistent, so the rate stays plausible after real submissions.
    submissions: 1000 + (p.serialNumber % 100) * 17,
    accepted: Math.round((1000 + (p.serialNumber % 100) * 17) * ({ Easy: 52, Medium: 41, Hard: 34 }[p.difficulty] + (p.serialNumber % 5)) / 100),
    acceptanceRate: { Easy: 52, Medium: 41, Hard: 34 }[p.difficulty] + (p.serialNumber % 5),
    createdBy: adminId,
    visibility: 'public',
    isPublished: true,
    isFeatured: p.serialNumber <= 9003,
  };
}

const oid = () => new mongoose.Types.ObjectId();

// pick `count` voters from `pool` deterministically, rotating by `seed`
function pickVoters(pool, count, seed, exclude = []) {
  const eligible = pool.filter((id) => !exclude.some((e) => e.equals(id)));
  const out = [];
  for (let i = 0; i < Math.min(count, eligible.length); i++) out.push(eligible[(seed + i) % eligible.length]);
  return out;
}

function buildComments(list, userIds, seedBase, pool) {
  const allIds = pool || Object.values(userIds);
  return list.map(([authorKey, text, up, down, days], idx) => {
    const author = userIds[authorKey];
    const upvotes = pickVoters(allIds, up, seedBase + idx, [author]);
    const downvotes = pickVoters(
      allIds.filter((id) => !upvotes.some((u) => u.equals(id))), down, seedBase + idx + 2, [author]);
    return {
      _id: oid(), content: text, author, upvotes, downvotes,
      createdAt: daysAgo(days, idx * 2),
    };
  });
}

async function upsertDiscussion(doc) {
  // Raw collection access so that the `problem` field is persisted whether or not
  // the Discussion schema already declares it. Matching by exact title keeps it idempotent.
  const now = new Date();
  const { createdAt, ...rest } = doc;
  await Discussion.collection.updateOne(
    { title: doc.title, isDemo: true },
    { $set: { ...rest, isDemo: true, updatedAt: now }, $setOnInsert: { createdAt: createdAt || now, __v: 0 } },
    { upsert: true }
  );
  return Discussion.collection.findOne({ title: doc.title, isDemo: true }, { projection: { _id: 1 } });
}

const approachTitle = (t) => `Approaches & Insights: ${t}`;

const CONTEST_NAMES = ['CodeThrone Marathon Round #3', 'CodeThrone Monthly Challenge #9'];
// Names used by older versions of the demo seed: removed on re-seed so they do not linger next to the new ones.
const LEGACY_CONTEST_NAMES = ['CodeThrone Demo Weekly Contest (Live)', 'CodeThrone Demo Monthly Challenge (Upcoming)'];

// ---------------------------------------------------------------------------
// DETERMINISTIC WORLD GENERATOR
// A seeded PRNG drives every random choice, so re-running the seed produces the same data
// (dates are relative to "today", the pattern is identical). Nothing here touches the database.
// ---------------------------------------------------------------------------
const hash32 = (s) => {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
const makeRng = (seed) => {
  let a = hash32(String(seed));
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const gauss = (rnd) => (rnd() + rnd() + rnd() + rnd() - 2) * 1.7; // ~N(0, 1)
const pickOne = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];
const pickWeighted = (rnd, items, weights) => {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rnd() * total;
  for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
};
const shuffled = (rnd, arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const utcDayStart = () => { const n = new Date(); return Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()); };

// One-line "idea" per problem, used to write contest editorials.
const PROBLEM_IDEAS = {
  'Two Sum': 'Hash map from value to index; check target - x before inserting x.',
  'Valid Parentheses': 'Stack of open brackets; every closer must match the top.',
  'Best Time to Buy and Sell Stock': 'Track the minimum price so far and the best profit in one pass.',
  'Longest Substring Without Repeating Characters': 'Sliding window with last-seen indices.',
  'Merge Intervals': 'Sort by start, then sweep and extend the current end.',
  'Coin Change': 'Bottom-up DP over amounts: dp[a] = 1 + min(dp[a - c]).',
  'Number of Islands': 'BFS/DFS flood fill from every unvisited land cell.',
  'Trapping Rain Water': 'Two pointers with running left/right maxima.',
  'Contains Duplicate': 'Insert into a hash set; a failed insert means a duplicate.',
  'Maximum Subarray': "Kadane's algorithm: cur = max(x, cur + x).",
  'Product of Array Except Self': 'Prefix products from the left, then multiply a running suffix.',
  'Climbing Stairs': 'Fibonacci-style DP with two variables.',
  'Reverse Linked List': 'Iterate with prev/cur/next pointers.',
  'Binary Search': 'Maintain the invariant that the target stays in [lo, hi].',
  'Kth Largest Element in an Array': 'Min-heap of size k, or quickselect.',
  'Top K Frequent Elements': 'Count with a map, then bucket by frequency.',
  'Group Anagrams': 'Hash map keyed by the sorted word.',
  'Daily Temperatures': 'Monotonic stack of indices with decreasing temperatures.',
  'Course Schedule': "Kahn's algorithm: the graph must be a DAG.",
  'Edit Distance': 'Two-string DP with insert, delete and replace transitions.',
};

// Past rated contests (all ended and finalised, so the rating updater never re-applies them).
const PAST_CONTESTS = [
  { name: 'CodeThrone Weekly Contest #31', endDays: 160, duration: 90, titles: ['Contains Duplicate', 'Valid Parentheses', 'Longest Substring Without Repeating Characters'] },
  { name: 'CodeThrone Weekly Contest #34', endDays: 132, duration: 90, titles: ['Best Time to Buy and Sell Stock', 'Maximum Subarray', 'Merge Intervals', 'Coin Change'] },
  { name: 'CodeThrone Monthly Challenge #7', endDays: 104, duration: 150, titles: ['Climbing Stairs', 'Group Anagrams', 'Number of Islands', 'Edit Distance'] },
  { name: 'CodeThrone Weekly Contest #38', endDays: 76, duration: 90, titles: ['Binary Search', 'Product of Array Except Self', 'Top K Frequent Elements', 'Trapping Rain Water'] },
  { name: 'CodeThrone Weekly Contest #41', endDays: 49, duration: 90, titles: ['Two Sum', 'Daily Temperatures', 'Course Schedule'] },
  { name: 'CodeThrone Biweekly Contest #12', endDays: 28, duration: 120, titles: ['Reverse Linked List', 'Kth Largest Element in an Array', 'Coin Change', 'Edit Distance'] },
  { name: 'CodeThrone Weekly Contest #45', endDays: 12, duration: 90, titles: ['Contains Duplicate', 'Climbing Stairs', 'Course Schedule', 'Edit Distance'] },
  { name: 'CodeThrone Weekly Contest #46', endDays: 5, duration: 90, titles: ['Valid Parentheses', 'Top K Frequent Elements', 'Number of Islands'] },
  { name: 'CodeThrone Weekly Contest #36', endDays: 118, duration: 90, titles: ['Valid Anagram', 'Move Zeroes', 'House Robber', 'Word Break'] },
  { name: 'CodeThrone Monthly Challenge #8', endDays: 62, duration: 150, titles: ['Majority Element', '3Sum', 'Longest Increasing Subsequence', 'Median of Two Sorted Arrays'] },
  { name: 'CodeThrone Weekly Contest #43', endDays: 35, duration: 90, titles: ['Missing Number', 'Container With Most Water', 'Jump Game', 'Sliding Window Maximum'] },
  { name: 'CodeThrone Biweekly Contest #13', endDays: 19, duration: 120, titles: ['Roman to Integer', 'Search in Rotated Sorted Array', 'Longest Consecutive Sequence', 'Minimum Window Substring'] },
];
const UPCOMING_EXTRA = { name: 'CodeThrone Weekly Contest #47', startDays: 6, duration: 90, titles: ['Single Number', 'Unique Paths II', 'Daily Temperatures', 'Largest Rectangle in Histogram'] };
const ALL_CONTEST_NAMES = [...CONTEST_NAMES, ...PAST_CONTESTS.map((c) => c.name), UPCOMING_EXTRA.name];

const CONTEST_RULES = '1. Contests are rated and the standings are final after the contest ends.\n2. No plagiarism or sharing of solutions while the contest is running.\n3. Each problem is scored by difficulty; ties are broken by the time of the last accepted submission plus penalties.\n4. Supported languages: C, C++, Java and Python.';

const gradeTitle = (titles, probs) => titles.filter((t) => probs[t]).map((t, i) => ({ problem: probs[t].id, score: 100 * (i + 1), order: i + 1 }));

const contestEditorial = (def) =>
  `## ${def.name} - Editorial\n\n${def.titles.map((t, i) => `**${String.fromCharCode(65 + i)}. ${t}**  \n${PROBLEM_IDEAS[t] || PROBLEM_IDEAS_EXTRA[t] || ''}`).join('\n\n')}\n\nThanks for participating! Share your own approaches in the discussion thread.`;

function streakStats(acceptedDates, now) {
  // identical logic to routes/profile.js (UTC days)
  if (!acceptedDates.length) return { current: 0, max: 0 };
  const dayMs = DAY;
  const todayUTC = Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate());
  const days = [...new Set(acceptedDates.map((d) => { const x = new Date(d); return Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate()); }))].sort((a, b) => b - a);
  let current = 0;
  if (Math.floor((todayUTC - days[0]) / dayMs) <= 1) {
    current = 1;
    for (let i = 1; i < days.length; i++) { if (Math.round((days[i - 1] - days[i]) / dayMs) === 1) current++; else break; }
  }
  let temp = 1, max = 1;
  for (let i = 1; i < days.length; i++) {
    if (Math.round((days[i - 1] - days[i]) / dayMs) === 1) { temp++; max = Math.max(max, temp); } else temp = 1;
  }
  return { current, max };
}

const LANG_LABEL = { cpp: 'cpp', python: 'python', java: 'java', c: 'c' };

/**
 * Build all generated demo content in memory.
 * ctx: { users:[{key,id,username,ratings,coins,gen}], probs:{title:{id,difficulty,tags,serial}}, contestIds:{name:ObjectId},
 *        mcq:[{_id,domain,correct}], adminId }
 */
function buildWorld(ctx) {
  const { users, probs, contestIds, mcq } = ctx;
  const now = Date.now();
  const dayStart = utcDayStart();
  const titles = Object.keys(probs).sort((a, b) => probs[a].serial - probs[b].serial);
  const diffRank = { Easy: 0, Medium: 1, Hard: 2 };
  const stamp = (d, frac) => Math.min(now - 60 * 1000, dayStart - d * DAY + frac * DAY);
  const hourFrac = (rnd) => { // evenings are busiest
    const h = pickWeighted(rnd, [8, 10, 12, 14, 16, 18, 19, 20, 21, 22, 23, 1], [2, 3, 3, 3, 4, 5, 6, 7, 8, 7, 4, 1]);
    return (h + rnd()) / 24;
  };
  const byKey = {};
  for (const u of users) {
    byKey[u.key] = {
      u, g: u.gen, rnd: makeRng(`user:${u.key}`), subs: [], firstAccept: {}, potd: [], activities: [],
      contestHistory: [], gameHistory: [], rapidFireHistory: [], form: [],
    };
  }

  // ---------------- submissions
  for (const st of Object.values(byKey)) {
    const { g, rnd } = st;
    const scored = titles.map((t) => ({ t, v: diffRank[probs[t].difficulty] + rnd() * 1.15 })).sort((a, b) => a.v - b.v);
    const nSolve = Math.max(2, Math.round(g.skill * titles.length));
    let target = scored.slice(0, nSolve).map((x) => x.t);
    const must = (g.must || []).filter((t) => probs[t]);
    if (must.length) target = target.filter((t) => !must.includes(t)).slice(0, Math.max(0, nSolve - must.length)).concat(must);
    const pool = scored.map((x) => x.t).filter((t) => !target.includes(t));

    // active days (streaky Markov chain), oldest -> newest
    const pStart = 0.08 + g.act * 0.5;
    const pStay = 0.35 + g.act * 0.55;
    const active = {};
    let on = rnd() < g.act;
    for (let d = g.since; d >= 0; d--) {
      on = on ? rnd() < pStay : rnd() < pStart;
      if (d < g.streak) on = true;
      if (g.streak > 0 && d === g.streak && g.streak < g.since) on = false;
      if (g.streak === 0 && d <= 1) on = false;
      active[d] = on;
    }

    let ptr = 0, att = 0;
    const solvedSoFar = [];
    const favLang = () => pickWeighted(rnd, g.langs.concat(['cpp', 'python', 'java', 'c']), g.langs.map((_, i) => (i === 0 ? 8 : 4)).concat([1, 1, 0.6, 0.3]));
    const failType = (hard) => pickWeighted(rnd, ['wrong', 'Time Limit Exceeded', 'Runtime Error'], hard ? [0.4, 0.4, 0.2] : [0.56, 0.24, 0.2]);
    const push = (title, status, ts, lang) => {
      const diff = diffRank[probs[title].difficulty];
      const rt = status === 'Time Limit Exceeded' ? 2000 : status === 'accepted'
        ? Math.round((lang === 'python' ? 40 : lang === 'java' ? 70 : 6) + rnd() * (lang === 'python' ? 120 : lang === 'java' ? 70 : 38) + diff * 14)
        : Math.round(rnd() * 25);
      const mem = Math.round(((lang === 'java' ? 36 : lang === 'python' ? 11 : 3) + rnd() * 14 + diff * 2) * 10) / 10;
      st.subs.push({ title, problem: probs[title].id, status, language: lang, runtime: rt, memory: mem, date: new Date(ts) });
      if (status === 'accepted' && st.firstAccept[title] === undefined) st.firstAccept[title] = ts;
    };
    const solveCurrent = (ts) => {
      const t = target[ptr];
      push(t, 'accepted', ts, favLang());
      solvedSoFar.push(t); ptr++; att = 0;
    };

    for (let d = g.since; d >= 0; d--) {
      if (!active[d]) continue;
      const n = 1 + (rnd() < g.act * 0.75 ? 1 : 0) + (rnd() < g.act * 0.45 ? 1 : 0) + (rnd() < 0.18 * g.skill ? 2 : 0);
      const fracs = Array.from({ length: n }, () => hourFrac(rnd)).sort((a, b) => a - b);
      let acceptedToday = false;
      for (const fr of fracs) {
        const ts = stamp(d, fr);
        const r = rnd();
        const pf = Math.max(0.14, 0.62 - 0.45 * g.skill);
        if (r < 0.36 && ptr < target.length) {
          if (att >= 3 || rnd() > pf) { solveCurrent(ts); acceptedToday = true; }
          else { att++; push(target[ptr], failType(diffRank[probs[target[ptr]].difficulty] === 2), ts, favLang()); }
        } else if (r < 0.74 && solvedSoFar.length) {
          const t = pickOne(rnd, solvedSoFar);
          if (rnd() < 0.9) { push(t, 'accepted', ts, favLang()); acceptedToday = true; } else push(t, failType(false), ts, favLang());
        } else if (pool.length && rnd() < 0.75) {
          push(pickOne(rnd, pool), failType(true), ts, favLang());
        } else if (solvedSoFar.length) {
          push(pickOne(rnd, solvedSoFar), 'accepted', ts, favLang()); acceptedToday = true;
        } else if (ptr < target.length) {
          if (att >= 2) { solveCurrent(ts); acceptedToday = true; } else { att++; push(target[ptr], failType(false), ts, favLang()); }
        }
      }
      if (!acceptedToday && d < g.streak) { // streak days always contain an accepted submission
        const ts = stamp(d, hourFrac(rnd));
        if (ptr < target.length && rnd() < 0.5) solveCurrent(ts);
        else if (solvedSoFar.length) push(pickOne(rnd, solvedSoFar), 'accepted', ts, favLang());
        else if (ptr < target.length) solveCurrent(ts);
      }
    }
  }

  // ---------------- problem of the day history (last 7 days; today's entry is created separately)
  const POTD_ROTATION = ['Climbing Stairs', 'Valid Parentheses', 'Binary Search', 'Maximum Subarray', 'Reverse Linked List', 'Group Anagrams', 'Number of Islands'];
  const potdDays = [];
  POTD_ROTATION.forEach((title, i) => {
    const d = i + 1;
    if (!probs[title]) return;
    const baseNow = new Date(dayStart);
    const potdDate = new Date(baseNow.getUTCFullYear(), baseNow.getUTCMonth(), baseNow.getUTCDate() - d, 0, 0, 0, 0);
    let count = 0;
    for (const st of Object.values(byKey)) {
      const fa = st.firstAccept[title];
      if (fa === undefined || fa > stamp(d, 0.98) || st.g.since < d) continue;
      if (st.rnd() > 0.6) continue;
      st.subs.push({ title, problem: probs[title].id, status: 'accepted', language: st.g.langs[0], runtime: Math.round(8 + st.rnd() * 60), memory: Math.round((4 + st.rnd() * 14) * 10) / 10, date: new Date(stamp(d, 0.45 + st.rnd() * 0.5)) });
      st.potd.push({ problemId: probs[title].id, date: potdDate, coinsEarned: 10 });
      count++;
    }
    potdDays.push({ title, date: potdDate, solvedCount: count });
  });

  // ---------------- contests (past)
  const eligible = (st, c) => st.g.since >= c.endDays + 1;
  const picks = {};
  for (const st of Object.values(byKey)) {
    const el = PAST_CONTESTS.map((c, i) => i).filter((i) => eligible(st, PAST_CONTESTS[i]));
    let chosen = el;
    if (el.length > st.g.contests) {
      const weights = el.map((i) => 1 + i * 0.35);
      const left = [...el]; const w = [...weights]; chosen = [];
      while (chosen.length < st.g.contests) {
        const k = left.indexOf(pickWeighted(st.rnd, left, w));
        chosen.push(left[k]); left.splice(k, 1); w.splice(k, 1);
      }
      chosen.sort((a, b) => a - b);
    }
    picks[st.u.key] = chosen;
    // rating path ending exactly at the user's current contest rating
    const m = chosen.length;
    const target = st.u.ratings.contestRating;
    st.contestPath = [];
    if (m) {
      const gain = target < 1350 ? Math.round((st.rnd() - 0.3) * 40) : Math.round((target - 1200) * 0.22 + (st.rnd() - 0.5) * 40);
      const deltas = Array.from({ length: m }, () => Math.round(gain / m + gauss(st.rnd) * 24));
      const diff = gain - deltas.reduce((a, b) => a + b, 0);
      deltas[m - 1] += diff;
      let before = target - gain;
      chosen.forEach((ci, k) => { st.contestPath.push({ ci, before, delta: deltas[k] }); before += deltas[k]; });
    }
  }

  const contests = [];
  PAST_CONTESTS.forEach((def, ci) => {
    const endTs = dayStart - def.endDays * DAY + 0.66 * DAY;
    const startTs = endTs - def.duration * 60 * 1000;
    const P = def.titles.length;
    const parts = [];
    for (const st of Object.values(byKey)) {
      const e = st.contestPath.find((x) => x.ci === ci);
      if (e) parts.push({ st, before: e.before, delta: e.delta, perf: e.before + 4 * e.delta + gauss(st.rnd) * 55 });
    }
    parts.sort((a, b) => b.perf - a.perf);
    const N = parts.length;
    const participants = parts.map((p, idx) => {
      const frac = idx / Math.max(N, 1);
      let k = idx === 0 ? P : frac < 0.15 ? P : frac < 0.38 ? P - 1 : frac < 0.68 ? P - 2 : frac < 0.88 ? 1 : 0;
      k = Math.max(0, Math.min(P, k));
      const rnd = p.st.rnd;
      const subs = [];
      let score = 0;
      for (let j = 0; j < P; j++) {
        const pr = probs[def.titles[j]];
        if (!pr) continue;
        if (j < k) {
          const attempts = 1 + (rnd() < 0.3 ? 1 : 0) + (rnd() < 0.1 ? 1 : 0);
          const at = Math.min(def.duration - 1, Math.round((0.1 + 0.2 * j + 0.38 * frac + rnd() * 0.08) * def.duration));
          subs.push({ problem: pr.id, score: 100 * (j + 1), timeSubmitted: new Date(startTs + at * 60000), penalty: (attempts - 1) * 5, attempts });
          score += 100 * (j + 1);
        } else if (j === k && rnd() < 0.6) {
          subs.push({ problem: pr.id, score: 0, timeSubmitted: new Date(startTs + Math.round((0.5 + rnd() * 0.45) * def.duration) * 60000), penalty: 0, attempts: 1 + Math.floor(rnd() * 3) });
        }
      }
      return { _id: oid(), user: p.st.u.id, username: p.st.u.username, score, rank: idx + 1, submissions: subs, joinTime: new Date(startTs - (10 + Math.floor(rnd() * 600)) * 60000), solved: k, before: p.before, delta: p.delta, st: p.st };
    });
    for (const p of participants) {
      p.st.contestHistory.push({ contest: contestIds[def.name], rank: p.rank, score: p.score, ratingChange: p.delta, problemsSolved: p.solved, totalProblems: P, date: new Date(endTs), name: def.name });
    }
    contests.push({
      def, kind: 'ended', startTs, endTs, status: 'ended', ratingsFinalized: true, createdTs: startTs - 14 * DAY,
      description: `A rated contest with ${P} problems. Problems range from warm-up to challenging, and the standings are final. ${P === 4 ? 'Four problems, the last one is tough!' : 'Three problems, solve as many as you can.'}`,
      editorial: contestEditorial(def),
      problems: gradeTitle(def.titles, probs),
      participants: participants.map(({ solved, before, delta, st, ...rest }) => rest),
    });
  });

  // ---------------- live + upcoming contests (participants only)
  const keysByAct = Object.values(byKey).sort((a, b) => b.g.act - a.g.act);
  const liveParts = keysByAct.slice(0, 9).map((st, idx) => {
    const solvedN = idx < 2 ? 2 : idx < 6 ? 1 : 0;
    const subs = [];
    let score = 0;
    const liveProblems = ['Two Sum', 'Merge Intervals', 'Coin Change'];
    for (let j = 0; j < solvedN; j++) {
      const pr = probs[liveProblems[j]];
      if (!pr) continue;
      const at = 6 + j * 9 + idx * 2;
      subs.push({ problem: pr.id, score: 100 * (j + 1), timeSubmitted: new Date(now - (30 - at) * 60000), penalty: 0, attempts: 1 + (idx % 2) });
      score += 100 * (j + 1);
    }
    return { _id: oid(), user: st.u.id, username: st.u.username, score, rank: 0, submissions: subs, joinTime: new Date(now - (31 + idx) * 60000) };
  });
  liveParts.sort((a, b) => b.score - a.score);
  liveParts.forEach((p, i) => { p.rank = i + 1; });
  const upcomingParts = (names, offset, n) => keysByAct.slice(offset, offset + n).map((st) => ({ _id: oid(), user: st.u.id, username: st.u.username, score: 0, rank: 0, submissions: [], joinTime: new Date(now - (1 + Math.floor(st.rnd() * 40)) * 3600 * 1000) }));
  const live = { participants: liveParts };
  const upcomingMonthly = { participants: upcomingParts(null, 2, 6) };
  const upcomingWeekly = { participants: upcomingParts(null, 0, 11) };

  // ---------------- 1v1 games
  const matchesFor = (countKey, ratingKey, seed) => {
    const rnd = makeRng(seed);
    const rem = {};
    users.forEach((u) => { rem[u.key] = u.gen[countKey]; });
    const out = [];
    for (let guard = 0; guard < 2000; guard++) {
      const open = users.filter((u) => rem[u.key] > 0);
      if (open.length < 2) break;
      const maxRem = Math.max(...open.map((u) => rem[u.key]));
      const A = pickOne(rnd, open.filter((u) => rem[u.key] === maxRem));
      const cands = open.filter((u) => u.key !== A.key);
      const B = pickWeighted(rnd, cands, cands.map((c) => 1 / (1 + Math.abs(c.ratings[ratingKey] - A.ratings[ratingKey]) / 140)));
      rem[A.key]--; rem[B.key]--;
      const span = Math.max(2, Math.min(A.gen.since, B.gen.since));
      const d = Math.floor(Math.pow(rnd(), 1.35) * span);
      out.push({ a: A, b: B, ts: stamp(d, hourFrac(rnd)), rnd });
    }
    out.sort((x, y) => x.ts - y.ts);
    return out;
  };
  const eloDelta = (ra, rb, s, K) => Math.round(K * (s - 1 / (1 + Math.pow(10, (rb - ra) / 400))));
  const finalizePaths = (matches, ratingKey) => {
    // total change per user, then start = target - total, so every user ends exactly at their rating
    const total = {};
    for (const m of matches) { total[m.a.key] = (total[m.a.key] || 0) + m.da; total[m.b.key] = (total[m.b.key] || 0) - 0 + m.db; }
    const cur = {};
    users.forEach((u) => { cur[u.key] = u.ratings[ratingKey] - (total[u.key] || 0); });
    for (const m of matches) {
      m.aBefore = cur[m.a.key]; m.bBefore = cur[m.b.key];
      cur[m.a.key] += m.da; cur[m.b.key] += m.db;
      m.aAfter = cur[m.a.key]; m.bAfter = cur[m.b.key];
    }
  };

  const gameMatches = matchesFor('games', 'gameRating', 'games');
  const easyMed = titles.filter((t) => probs[t].difficulty !== 'Hard');
  const games = [];
  gameMatches.forEach((m, i) => {
    const rnd = m.rnd;
    const draw = rnd() < 0.07;
    const expA = 1 / (1 + Math.pow(10, (m.b.ratings.gameRating - m.a.ratings.gameRating) / 400));
    const sA = draw ? 0.5 : rnd() < expA + 0.03 ? 1 : 0;
    m.sA = sA; m.da = eloDelta(m.a.ratings.gameRating, m.b.ratings.gameRating, sA, 24); m.db = -m.da;
    m.problem = easyMed[(i * 7 + 3) % easyMed.length];
    games.push(m);
  });
  finalizePaths(games, 'gameRating');
  for (const m of games) {
    const resA = m.sA === 1 ? 'win' : m.sA === 0 ? 'lose' : 'draw';
    const resB = m.sA === 1 ? 'lose' : m.sA === 0 ? 'win' : 'draw';
    const A = byKey[m.a.key], B = byKey[m.b.key];
    const pid = probs[m.problem].id;
    A.gameHistory.push({ opponent: m.b.id, result: resA, ratingChange: m.da, problem: pid, date: new Date(m.ts) });
    B.gameHistory.push({ opponent: m.a.id, result: resB, ratingChange: m.db, problem: pid, date: new Date(m.ts) });
    A.form.push({ result: resA === 'win' ? 'W' : resA === 'lose' ? 'L' : 'D', gameType: 'game', date: new Date(m.ts), ratingChange: m.da });
    B.form.push({ result: resB === 'win' ? 'W' : resB === 'lose' ? 'L' : 'D', gameType: 'game', date: new Date(m.ts), ratingChange: m.db });
    A.activities.push({ type: 'game', date: new Date(m.ts), message: `${resA === 'win' ? 'Won' : resA === 'lose' ? 'Lost' : 'Drew'} a 1v1 duel against ${m.b.username} on ${m.problem}` });
    B.activities.push({ type: 'game', date: new Date(m.ts), message: `${resB === 'win' ? 'Won' : resB === 'lose' ? 'Lost' : 'Drew'} a 1v1 duel against ${m.a.username} on ${m.problem}` });
  }

  // ---------------- rapid fire
  const rfMatches = matchesFor('rf', 'rapidFireRating', 'rapidfire');
  const rfGames = [];
  rfMatches.forEach((m) => {
    const rnd = m.rnd;
    const side = (u) => {
      const p = Math.max(0.3, Math.min(0.92, 0.4 + (u.ratings.rapidFireRating - 1200) / 2700));
      const answered = 8 + Math.floor(rnd() * 3);
      let correct = 0;
      for (let q = 0; q < answered; q++) if (rnd() < p) correct++;
      return { answered, correct, wrong: answered - correct, score: correct - 0.5 * (answered - correct) };
    };
    m.sa = side(m.a); m.sb = side(m.b);
    const sA = m.sa.score === m.sb.score ? 0.5 : m.sa.score > m.sb.score ? 1 : 0;
    m.sA = sA; m.da = eloDelta(m.a.ratings.rapidFireRating, m.b.ratings.rapidFireRating, sA, 20); m.db = -m.da;
    rfGames.push(m);
  });
  finalizePaths(rfGames, 'rapidFireRating');
  const domains = { dsa: 3, 'system-design': 3, aiml: 2, aptitude: 2 };
  rfGames.forEach((m, i) => {
    const resA = m.sA === 1 ? 'win' : m.sA === 0 ? 'lose' : 'draw';
    const resB = m.sA === 1 ? 'lose' : m.sA === 0 ? 'win' : 'draw';
    const A = byKey[m.a.key], B = byKey[m.b.key];
    A.rapidFireHistory.push({ opponent: m.b.id, result: resA, ratingChange: m.da, score: m.sa.score, correctAnswers: m.sa.correct, wrongAnswers: m.sa.wrong, totalQuestions: 10, date: new Date(m.ts) });
    B.rapidFireHistory.push({ opponent: m.a.id, result: resB, ratingChange: m.db, score: m.sb.score, correctAnswers: m.sb.correct, wrongAnswers: m.sb.wrong, totalQuestions: 10, date: new Date(m.ts) });
    A.form.push({ result: resA === 'win' ? 'W' : resA === 'lose' ? 'L' : 'D', gameType: 'rapidfire', date: new Date(m.ts), ratingChange: m.da });
    B.form.push({ result: resB === 'win' ? 'W' : resB === 'lose' ? 'L' : 'D', gameType: 'rapidfire', date: new Date(m.ts), ratingChange: m.db });
    A.activities.push({ type: 'rapidfire', date: new Date(m.ts), message: `Scored ${m.sa.score} in Rapid Fire against ${m.b.username} (${resA})` });
    B.activities.push({ type: 'rapidfire', date: new Date(m.ts), message: `Scored ${m.sb.score} in Rapid Fire against ${m.a.username} (${resB})` });
    // question set: 3 dsa + 3 system design + 2 aiml + 2 aptitude, rotated deterministically
    m.questionSet = [];
    for (const [dom, cnt] of Object.entries(domains)) {
      const list = mcq.filter((q) => q.domain === dom);
      for (let k = 0; k < cnt && list.length; k++) m.questionSet.push(list[(i * 3 + k) % list.length]);
    }
  });

  // ---------------- contests -> form/activities, then per-user stats
  for (const st of Object.values(byKey)) {
    for (const h of st.contestHistory) {
      st.form.push({ result: h.ratingChange > 0 ? 'W' : h.ratingChange < 0 ? 'L' : 'D', gameType: 'contest', date: h.date, ratingChange: h.ratingChange });
      st.activities.push({ type: 'contest', date: h.date, message: `Finished #${h.rank} in ${h.name} (${h.ratingChange >= 0 ? '+' : ''}${h.ratingChange} rating)` });
    }
  }

  const allTags = {};
  titles.forEach((t) => probs[t].tags.forEach((tag) => { allTags[tag] = (allTags[tag] || 0) + 1; }));
  const topicNames = Object.entries(allTags).filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([t]) => t);

  const result = {};
  for (const st of Object.values(byKey)) {
    const { u, rnd } = st;
    st.subs.sort((a, b) => a.date - b.date);
    const accepted = st.subs.filter((s) => s.status === 'accepted');
    const solvedTitles = [...new Set(accepted.map((s) => s.title))];
    const solvedIds = solvedTitles.map((t) => probs[t].id);
    const byDiff = { easy: 0, medium: 0, hard: 0 };
    solvedTitles.forEach((t) => { byDiff[probs[t].difficulty.toLowerCase()]++; });
    for (const t of solvedTitles) st.activities.push({ type: 'solve', date: new Date(st.firstAccept[t]), message: `Solved ${t} (${probs[t].difficulty})` });
    const attempted = new Set(st.subs.map((s) => s.title)).size;
    const streak = streakStats(accepted.map((s) => s.date), now);
    const wl = (arr, key) => ({ w: arr.filter((x) => x.result === 'win').length, l: arr.filter((x) => x.result === 'lose').length, d: arr.filter((x) => x.result === 'draw').length });
    const gh = wl(st.gameHistory), rh = wl(st.rapidFireHistory);
    const ch = st.contestHistory;
    const formFor = (type) => st.form.filter((f) => f.gameType === type).sort((a, b) => b.date - a.date).slice(0, 5);
    const recentGameForm = [...formFor('game'), ...formFor('rapidfire'), ...formFor('contest')];
    const latest = [...st.form].sort((a, b) => b.date - a.date).slice(0, 5).map((f) => f.result);
    const solvedSet = new Set(solvedTitles);
    const topicProgress = topicNames.map((tag) => ({
      topic: tag,
      solved: titles.filter((t) => probs[t].tags.includes(tag) && solvedSet.has(t)).length,
      total: allTags[tag],
    }));
    const badges = [];
    const addBadge = (name, description, icon, ts) => badges.push({ name, description, earnedAt: new Date(ts), iconUrl: icon });
    const firstTs = accepted.length ? Math.min(...accepted.map((s) => +s.date)) : now;
    if (accepted.length) addBadge('First Blood', 'Got your first Accepted submission', 'zap', firstTs);
    if (solvedTitles.length >= 5) addBadge('Problem Solver', 'Solved 5 problems', 'check', st.subs.find((s, i) => new Set(accepted.filter((a) => +a.date <= +s.date).map((a) => a.title)).size >= 5)?.date || firstTs);
    if (solvedTitles.length >= 10) addBadge('Decathlete', 'Solved 10 problems', 'award', now - 20 * DAY);
    if (solvedTitles.length >= 18) addBadge('Completionist', 'Solved almost every demo problem', 'crown', now - 6 * DAY);
    if (byDiff.hard >= 1) addBadge('Hard Mode', 'Solved a Hard problem', 'flame', now - 30 * DAY);
    if (streak.max >= 7) addBadge('Week Warrior', 'Maintained a 7 day streak', 'calendar', now - 40 * DAY);
    if (streak.max >= 21) addBadge('Streak Master', 'Maintained a 21 day streak', 'trophy', now - 15 * DAY);
    if (ch.length >= 1) addBadge('Contestant', 'Took part in a rated contest', 'flag', +ch[0].date);
    if (ch.some((c) => c.rank <= 10)) addBadge('Top 10 Finish', 'Finished in the top 10 of a contest', 'medal', +ch.find((c) => c.rank <= 10).date);
    if (ch.some((c) => c.rank === 1)) addBadge('Contest Champion', 'Won a contest', 'trophy', +ch.find((c) => c.rank === 1).date);
    if (u.ratings.contestRating >= 1800) addBadge('Expert', 'Reached a contest rating of 1800', 'star', now - 25 * DAY);
    if (u.ratings.contestRating >= 2200) addBadge('Master', 'Reached a contest rating of 2200', 'gem', now - 10 * DAY);
    if (gh.w >= 10) addBadge('Duelist', 'Won 10 one-on-one games', 'swords', now - 12 * DAY);
    if (rh.w >= 6) addBadge('Rapid Thinker', 'Won 6 Rapid Fire games', 'bolt', now - 9 * DAY);
    if (st.potd.length >= 3) addBadge('POTD Regular', 'Solved the Problem of the Day 3 times', 'sun', now - 3 * DAY);

    st.activities.sort((a, b) => b.date - a.date);
    const bookmarkPool = titles.filter((t) => !solvedSet.has(t));
    const bookmarked = shuffled(rnd, bookmarkPool.length >= 2 ? bookmarkPool : titles).slice(0, 2 + Math.floor(rnd() * 3)).map((t) => probs[t].id);
    const langCount = {};
    st.subs.forEach((s) => { langCount[s.language] = (langCount[s.language] || 0) + 1; });
    const prefLang = Object.entries(langCount).sort((a, b) => b[1] - a[1])[0]?.[0] || 'cpp';

    result[u.key] = {
      submissions: st.subs.map(({ title, ...s }) => s),
      solvedProblems: solvedIds,
      bookmarkedProblems: bookmarked,
      solvedTitles,
      stats: {
        problemsSolved: { total: solvedTitles.length, easy: byDiff.easy, medium: byDiff.medium, hard: byDiff.hard },
        problemsAttempted: attempted, totalSubmissions: st.subs.length, correctSubmissions: accepted.length,
        accuracy: st.subs.length ? Math.round((accepted.length / st.subs.length) * 100) : 0,
        currentStreak: streak.current, maxStreak: streak.max,
        lastSubmissionDate: st.subs.length ? st.subs[st.subs.length - 1].date : undefined,
        gamesPlayed: st.gameHistory.length, gamesWon: gh.w, gamesLost: gh.l, gamesTied: gh.d,
        contestsPlayed: ch.length, contestsWon: ch.filter((c) => c.ratingChange > 0).length, contestsLost: ch.filter((c) => c.ratingChange < 0).length, contestsTied: ch.filter((c) => c.ratingChange === 0).length,
        rapidFireGamesPlayed: st.rapidFireHistory.length, rapidFireGamesWon: rh.w, rapidFireGamesLost: rh.l, rapidFireGamesTied: rh.d,
      },
      topicProgress, badges, recentActivities: st.activities.slice(0, 12).map((a) => ({ type: a.type, date: a.date, message: a.message })),
      contestHistory: ch.map(({ name, ...c }) => c), gameHistory: st.gameHistory, rapidFireHistory: st.rapidFireHistory,
      recentGameForm, latestForm: latest.length ? latest : ['-'], solvedPOTD: st.potd, preferredLanguage: prefLang,
    };
  }
  return { perUser: result, contests, live, upcomingMonthly, upcomingWeekly, games, rfGames, potdDays };
}

// ---------------------------------------------------------------------------
// ANNOUNCEMENTS + REDEEM STORE
// ---------------------------------------------------------------------------
const ANNOUNCEMENT_TITLES = [
  '[Demo] Welcome to CodeThrone!', '[Demo] New: Smart Hints and Community Insights',
  '[Demo] Weekly contests every Sunday: schedule and rating rules', '[Demo] Scheduled maintenance window this Saturday',
  '[Demo] Community guidelines updated', '[Demo] Campus ambassador and partner drive is open',
];
// Old (pre-[Demo]) titles, only ever removed when owned by a demo user.
const LEGACY_ANNOUNCEMENT_TITLES = ['Welcome to CodeThrone!', 'New: Smart Hints and Community Insights'];

const ANNOUNCEMENTS_DEMO = [
  { title: ANNOUNCEMENT_TITLES[0], type: 'general', priority: 'medium', pinned: true, ageDays: 175, tags: ['welcome'],
    content: 'Welcome to **CodeThrone**! Solve problems, join contests, battle friends in 1v1 games and climb the leaderboard. This is demo data created by the seed script.' },
  { title: ANNOUNCEMENT_TITLES[1], type: 'feature', priority: 'high', pinned: false, ageDays: 60, tags: ['feature', 'hints', 'community'],
    content: 'Stuck on a problem? Use **Smart Hints** in the editor for a nudge without spoilers, and check the **Community Insights** tab on each problem to see the best approaches shared by other coders.' },
  { title: ANNOUNCEMENT_TITLES[2], type: 'contest', priority: 'high', pinned: true, ageDays: 4, tags: ['contest', 'schedule', 'rating'], link: '/contests', contest: 'weekly',
    content: '## Contest schedule\n\n- **Weekly Contest**: every Sunday, 90 minutes, 3-4 problems\n- **Biweekly Contest**: every second Saturday, 120 minutes\n- **Monthly Challenge**: the first weekend of the month, 150 minutes\n\n### Rating rules\nRatings are Elo-style and update automatically once a contest has ended. Register early from the **Contests** page. Good luck!' },
  { title: ANNOUNCEMENT_TITLES[3], type: 'maintenance', priority: 'critical', pinned: false, ageDays: 1, tags: ['maintenance'], expiresInDays: 2,
    content: 'We will upgrade our database on **Saturday from 02:00 to 03:00 UTC**. Submissions and games may be unavailable for up to 20 minutes during this window. Contests are not scheduled during the maintenance.' },
  { title: ANNOUNCEMENT_TITLES[4], type: 'update', priority: 'medium', pinned: false, ageDays: 100, tags: ['community', 'rules'], link: '/discussion',
    content: 'We refreshed the **community guidelines**: be kind, keep spoilers inside the approach threads, and never share contest solutions before the contest ends. Read the pinned post in Discussions for the details.' },
  { title: ANNOUNCEMENT_TITLES[5], type: 'general', priority: 'low', pinned: false, ageDays: 30, tags: ['community', 'opportunity'], link: '/discussion',
    content: 'We are looking for **campus ambassadors** and **community moderators**. Perks include a special profile badge, bonus coins for the Redeem store and a recommendation letter. Reply to the hiring thread in Discussions to apply. College clubs interested in partner contests can reach out the same way.' },
];

const storeSvg = (label, color) =>
  'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="${color}"/><text x="150" y="160" font-family="Arial,sans-serif" font-size="26" font-weight="bold" fill="#111" text-anchor="middle">${label}</text></svg>`);

const REDEEM_DEMO = [
  { name: 'CodeThrone Logo T-Shirt', description: 'Soft cotton tee with the CodeThrone crown on the chest. Sizes S to XXL.', coinsCost: 800, category: 'clothing', imageUrl: storeSvg('T-Shirt', '#F5C518'), popularity: 92 },
  { name: 'Developer Sticker Pack (10 pcs)', description: 'Ten vinyl laptop stickers: algorithms, big-O jokes and the CodeThrone logo.', coinsCost: 150, category: 'accessories', imageUrl: storeSvg('Stickers', '#34D399'), popularity: 88 },
  { name: 'CodeThrone Hoodie', description: 'Warm midnight hoodie for late night contests. Embroidered logo, unisex fit.', coinsCost: 2400, category: 'clothing', imageUrl: storeSvg('Hoodie', '#A78BFA'), popularity: 80 },
  { name: 'Coffee Mug: while(!success) try();', description: 'Ceramic 350 ml mug, dishwasher safe.', coinsCost: 450, category: 'accessories', imageUrl: storeSvg('Mug', '#60A5FA'), popularity: 75 },
  { name: 'Premium Membership - 1 Month', description: 'Unlock extra Smart Hints, detailed editorials and an ad-free experience for a month.', coinsCost: 1200, category: 'vouchers', imageUrl: storeSvg('Premium', '#FBBF24'), popularity: 95 },
  { name: 'Shopping Gift Voucher (500)', description: 'A 500 rupee digital shopping voucher delivered by email.', coinsCost: 2000, category: 'vouchers', imageUrl: storeSvg('Voucher', '#F87171'), popularity: 70 },
  { name: 'Algorithms Illuminated (4-book set)', description: 'A clear, friendly four volume introduction to algorithms.', coinsCost: 1800, category: 'books', imageUrl: storeSvg('Books', '#FCD34D'), popularity: 65 },
  { name: 'Aluminium Laptop Stand', description: 'Foldable and portable stand with six height settings.', coinsCost: 1400, category: 'accessories', imageUrl: storeSvg('Laptop Stand', '#9CA3AF'), popularity: 55 },
  { name: 'Hot-swap Mechanical Keyboard', description: '75% layout, tactile switches, USB-C. Perfect for fast typing in contests.', coinsCost: 6500, category: 'electronics', imageUrl: storeSvg('Keyboard', '#06B6D4'), popularity: 60 },
  { name: 'Wireless Noise-cancelling Headphones', description: 'Over-ear headphones with 30 hours of battery. Great for focus sessions.', coinsCost: 5200, category: 'electronics', imageUrl: storeSvg('Headphones', '#F59E0B'), popularity: 72 },
];

const DEMO_EMAIL_RE = new RegExp(`${DEMO_DOMAIN.replace(/\./g, '\\.')}$`, 'i');
const DEMO_SERIALS = PROBLEMS.map((p) => p.serialNumber);
const DEMO_PROBLEM_TITLES = PROBLEMS.map((p) => p.title);
const GENERAL_ALL = [...GENERAL_DISCUSSIONS, ...GENERAL_MORE, ...GENERAL_EXTRA];
const DISCUSSION_TITLES = [...PROBLEMS.map((p) => approachTitle(p.title)), ...GENERAL_ALL.map((d) => d.title)];

// Demo problems = fixed serialNumber AND fixed title (regardless of current owner).
const demoProblemFilter = () => ({ serialNumber: { $in: DEMO_SERIALS }, title: { $in: DEMO_PROBLEM_TITLES } });

// Demo discussions: flagged isDemo, linked to a demo problem, or (legacy, pre-flag) a demo title written by a demo user.
const demoDiscussionFilter = (demoProblemIds, demoUserIds) => ({
  $or: [
    { isDemo: true },
    { problem: { $in: demoProblemIds } },
    { title: { $in: DISCUSSION_TITLES }, author: { $in: demoUserIds } },
  ],
});

async function findDemoProblemIds() {
  const rows = await Problem.find(demoProblemFilter()).select('_id serialNumber title');
  const byKey = new Map(PROBLEMS.map((p) => [`${p.serialNumber}|${p.title}`, true]));
  return rows.filter((r) => byKey.has(`${r.serialNumber}|${r.title}`)).map((r) => r._id);
}

function clearInsightCache(problemIds) {
  try {
    if (!problemIds || !problemIds.length) invalidateInsights();
    else problemIds.forEach((id) => invalidateInsights(id));
  } catch { /* cache is best effort */ }
}

// ---------------------------------------------------------------------------
// RAPID FIRE MCQ QUESTIONS + CHAT ROOMS (demo only; flagged isDemo so they are removed with the demo data)
// ---------------------------------------------------------------------------
// Chat history. [authorKey, text, hoursAgo, replyToIndex|null, extra?]  extra: { type:'code', language } or { react: ['emoji', ...] }
const CHAT_MESSAGES = {
  'General': [
    ['admin', 'Welcome to the General room! Introduce yourself, share your progress and be kind to each other.', 700, null],
    ['meera_nair', 'Hi everyone! Just joined. Total beginner, but I solved my first 5 problems this week.', 690, null, { react: ['👏', '🎉'] }],
    ['priya', 'Welcome Meera! Consistency is everything. One problem a day beats a 10 hour weekend binge.', 689, 1],
    ['vikram_cp', 'Welcome! Which language are you using?', 688, 1],
    ['meera_nair', 'Python for now. Thinking about learning C++ later.', 687, 3],
    ['ananya_gm', 'Python is perfect to start with. Learn the patterns first, syntax is secondary.', 686, 4, { react: ['👍'] }],
    ['aakash', 'Anyone doing the weekly contest tonight?', 240, null],
    ['kenji_dev', 'Yes, I will be there. Time zone is a bit painful from Tokyo, but worth it.', 239, 6],
    ['maria_codes', 'In! Hoping to solve at least three this time.', 238, 6],
    ['oleg_algo', 'Good luck all. See you in the standings.', 237, null, { react: ['🔥'] }],
    ['neha_bytes', 'That contest was brutal. Problem C took me an hour.', 214, null],
    ['alex_kim', 'Same! The editorial for C is really clever, read it after the contest.', 213, 10],
    ['rohan_dp', 'Reminder: the study group check-in thread is pinned in Discussions.', 170, null, { react: ['📌'] }],
    ['sneha', 'Just hit a 5 day streak! Small win but I am proud.', 120, null, { react: ['🎉', '🔥', '👏'] }],
    ['fatima_dsa', 'Nice one Sneha! Keep going.', 119, 13],
    ['karthik_s', 'Does anyone know how coins are earned apart from the problem of the day?', 96, null],
    ['aakash', 'Contests and Rapid Fire wins give coins too. You can spend them in the Redeem store.', 95, 15],
    ['zara_stack', 'The Redeem store has stickers now, I am saving up for the hoodie.', 94, 15, { react: ['😍'] }],
    ['tanvi_ml', 'Good morning everyone! What are you solving today?', 50, null],
    ['liam_codes', 'Daily Temperatures. Monotonic stack finally clicked.', 49, 18, { react: ['💡'] }],
    ['arjun_r', 'Nice. After that try next greater element II, it is the circular version.', 48, 19],
    ['dev_patel', 'I am stuck on Group Anagrams, the sorted key idea is a bit confusing for me.', 20, null],
    ['priya', 'Think of the sorted word as a fingerprint. Two words with the same letters have the same fingerprint.', 19, 21, { react: ['👍', '💡'] }],
    ['dev_patel', 'Oh! That makes sense. Thanks Priya!', 19, 22],
    ['admin', 'Reminder: a new weekly contest is coming up. Check the Contest page for the schedule.', 4, null, { react: ['🚀'] }],
    ['vikram_cp', 'Ready for it. Warming up with two medium problems.', 3, 24],
  ],
  'Help & Doubts': [
    ['admin', 'Stuck on a problem? Ask here, and please mention the problem name and what you have tried so far.', 680, null],
    ['sneha', 'My Two Sum solution works on the samples but gives TLE. I am using two nested loops.', 600, null],
    ['aakash', 'n goes up to 10^5, so O(n^2) is too slow. Think about a hash map from value to index.', 599, 1, { react: ['👍'] }],
    ['sneha', 'That fixed it, thanks!', 598, 2],
    ['tanvi_ml', 'Why do I get Runtime Error on Valid Parentheses with input ")"?', 400, null],
    ['rahul', 'Probably calling top() on an empty stack. Check for empty before accessing the top.', 399, 4, { react: ['💡'] }],
    ['tanvi_ml', 'Yes that was it, thank you!', 398, 5],
    ['dev_patel', 'Can someone explain what the difference between a subarray and a subsequence is?', 300, null],
    ['chen_wei', 'A subarray is contiguous. A subsequence keeps the order but can skip elements. [1, 3] is a subsequence of [1, 2, 3] but not a subarray.', 299, 7, { react: ['👍', '🙏'] }],
    ['meera_nair', 'My Binary Search code loops forever on some inputs.', 150, null],
    ['kenji_dev', 'Check whether you update lo = mid + 1 and hi = mid - 1. If you write lo = mid, the window never shrinks when lo and hi are adjacent.', 149, 9],
    ['meera_nair', 'Found it, I had lo = mid. Fixed!', 148, 10, { react: ['🎉'] }],
    ['liam_codes', 'Question about C++: why does my code print garbage for the product array when n = 2?', 90, null],
    ['oleg_algo', 'Probably an uninitialised vector or reading beyond the bounds. Initialise the answer array with ones.', 89, 12],
    ['liam_codes', 'Yes, I forgot to initialise. Thanks Oleg!', 88, 13],
    ['ishaan_k', 'What is the best way to practise recursion?', 40, null],
    ['ananya_gm', 'Draw the recursion tree for tiny inputs by hand. Then implement it, then add memoization. Fibonacci, climbing stairs, subsets, in that order.', 39, 15, { react: ['🔥', '👍'] }],
    ['ishaan_k', 'Great plan, starting with the tree drawings.', 38, 16],
    ['fatima_dsa', 'Reminder: you can use the Smart Hint button in the editor if you are stuck.', 12, null],
    ['neha_bytes', 'Is the Edit Distance recurrence the same as LCS?', 8, null],
    ['alex_kim', 'Very similar table, but the transitions differ: edit distance has insert/delete/replace with cost 1, LCS only extends on matches.', 7, 19, { react: ['💡'] }],
    ['kenji_dev', 'int lo = 0, hi = n - 1;\nwhile (lo <= hi) {\n    int mid = lo + (hi - lo) / 2;\n    if (a[mid] == t) return mid;\n    if (a[mid] < t) lo = mid + 1; else hi = mid - 1;\n}\nreturn -1;', 6, 9, { type: 'code', language: 'cpp' }],
  ],
  'DSA Discussion': [
    ['admin', 'Algorithms, data structures and interview prep. Share patterns, tricks and resources here.', 650, null],
    ['ananya_gm', 'Pattern of the week: monotonic stack. Next greater element, daily temperatures, histogram rectangles.', 500, null, { react: ['🔥', '📌'] }],
    ['oleg_algo', 'The invariant is "stack is decreasing from bottom to top". Everything else follows.', 499, 1],
    ['vikram_cp', 'Adding sliding window maximum to the list, it uses a monotonic deque.', 498, 1, { react: ['👍'] }],
    ['chen_wei', 'Quick trick: for a problem asking "number of subarrays with sum k", think prefix sums plus a hash map.', 420, null, { react: ['💡'] }],
    ['sofia_hacks', 'Does that also work with negative numbers?', 419, 4],
    ['chen_wei', 'Yes, that is the beauty of it. Two pointers fails with negatives, the prefix hash map does not.', 418, 5, { react: ['👍'] }],
    ['kenji_dev', 'When do you choose Dijkstra over BFS?', 300, null],
    ['oleg_algo', 'BFS for unweighted graphs (or all weights equal). Dijkstra when edges have different non-negative weights. 0-1 BFS with a deque for weights 0 and 1.', 299, 7, { react: ['🙏'] }],
    ['zara_stack', 'And Bellman-Ford when you have negative edges.', 298, 8],
    ['rohan_dp', 'DP tip: the state is the smallest set of information that lets you make future decisions without looking back.', 220, null, { react: ['💡', '🔥'] }],
    ['ananya_gm', 'I like to think: what do I need to know at step i to decide step i + 1?', 219, 10],
    ['arjun_r', 'Is a trie worth learning for interviews?', 160, null],
    ['vikram_cp', 'Yes, at least the basics: insert, search, prefix search. It appears in autocomplete and word-search style problems.', 159, 12],
    ['priya', 'Union-find too. It makes connected-components problems trivial.', 158, 12, { react: ['👍'] }],
    ['alex_kim', 'Tip: always state the complexity out loud at the end of your solution in interviews.', 100, null],
    ['maria_codes', 'And mention the space too. Interviewers love hearing the trade-offs.', 99, 15],
    ['aakash', 'Today I finally understood why heapify is O(n). The lower levels have many nodes but sift very little.', 60, null, { react: ['🤯'] }],
    ['oleg_algo', 'The sum n/2 * 0 + n/4 * 1 + n/8 * 2 ... converges to O(n). Nice discovery.', 59, 17],
    ['karthik_s', 'What is a good order to learn graph algorithms?', 30, null],
    ['ananya_gm', 'BFS/DFS, connected components, topological sort, Dijkstra, then union-find and minimum spanning tree.', 29, 19, { react: ['👍', '📌'] }],
    ['karthik_s', 'Saving that list, thank you!', 28, 20],
    ['neha_bytes', 'Course Schedule is a great first topological sort problem.', 10, 19],
    ['chen_wei', 'for x in nums:\n    prefix += x\n    ans += count.get(prefix - k, 0)\n    count[prefix] = count.get(prefix, 0) + 1', 8, 4, { type: 'code', language: 'python' }],
  ],
  'Contest Lounge': [
    ['admin', 'Welcome to the Contest Lounge. Discuss contests here AFTER they have ended. No spoilers during live contests.', 500, null, { react: ['📌'] }],
    ['ananya_gm', 'That was a fun contest! Problem D had a really nice observation.', 410, null],
    ['oleg_algo', 'Agreed. I got stuck on C for 40 minutes because of a wrong edge direction.', 409, 1],
    ['vikram_cp', 'My rating went from 2320 to 2380, finally.', 408, null, { react: ['🎉'] }],
    ['kenji_dev', 'Congrats Vikram! I dropped 20 points, but I learned a lot from the editorial.', 407, 3],
    ['alex_kim', 'Virtual contests are the best preparation. Do them under real conditions.', 300, null],
    ['neha_bytes', 'How do ratings change? Is it Elo style?', 299, 5],
    ['ananya_gm', 'Yes, a Codeforces-like Elo. Your change depends on how much your rank beats the expectation from your rating.', 298, 6, { react: ['👍'] }],
    ['zara_stack', 'Does the rating update right after the contest?', 297, 6],
    ['admin', 'Ratings are updated automatically once the contest ends and the leaderboard is finalised.', 296, 8],
    ['arjun_r', 'Upcoming contest is in a few days, anyone else registering?', 120, null],
    ['rohan_dp', 'Registered. Practising DP problems this week.', 119, 10],
    ['sofia_hacks', 'Registered too. Hoping to solve three problems.', 118, 10],
    ['meera_nair', 'First rated contest for me. Nervous but excited!', 100, null, { react: ['💪', '🎉'] }],
    ['priya', 'Just read the problems fully, solve the easiest first, and do not panic. You will do great.', 99, 13],
    ['vikram_cp', 'Weekly contest results are up. Check the leaderboard, great performances all around.', 30, null],
    ['liam_codes', 'Solved 2 out of 4, my best result yet.', 29, 15, { react: ['🔥'] }],
    ['alex_kim', 'Nice! The next goal is 3 out of 4.', 28, 16],
    ['admin', 'A live contest is running right now. Good luck to all participants!', 1, null, { react: ['🚀'] }],
  ],
  'Interview Prep': [
    ['admin', 'Share interview experiences, mock interview partners and prep resources here.', 600, null],
    ['vikram_cp', 'Mock interview partner needed for a 45 minute session this weekend. I can do the interviewer role first.', 400, null],
    ['maria_codes', 'I can pair with you on Saturday. Is evening UTC fine?', 399, 1],
    ['vikram_cp', 'Perfect, I will create a call link.', 398, 2],
    ['zara_stack', 'Behavioural tip: prepare 5 stories that cover conflict, failure, leadership, ambiguity and a technical win.', 300, null, { react: ['💡', '📌'] }],
    ['fatima_dsa', 'And always quantify the results. "Reduced latency by 30%" beats "made it faster".', 299, 4, { react: ['👍'] }],
    ['karthik_s', 'How early should I start preparing for campus placements?', 200, null],
    ['aakash', 'Ideally 6 months before. Start with the roadmap pinned in Discussions and do at least one timed mock a week in the last 2 months.', 199, 6],
    ['tanvi_ml', 'Any tips for the HR round?', 150, null],
    ['neha_bytes', 'Be honest, research the company, and have a clear answer for why you want to join them. Also prepare 2-3 questions to ask the interviewer.', 149, 8, { react: ['👍'] }],
    ['ananya_gm', 'Reminder: after every mock interview, write down 3 things that went well and 3 to improve. It compounds.', 100, null],
    ['kenji_dev', 'We should do a mock interview night every Friday. Maria created a thread about it in Discussions.', 60, null],
    ['maria_codes', 'Yes! Let us use this room to coordinate pairs.', 59, 12],
    ['alex_kim', 'I am free on Friday mornings UTC.', 58, 13],
    ['liam_codes', 'Evenings for me. Add me to the list please.', 57, 13],
    ['maria_codes', 'Pairs posted in the Discussions thread, check your name!', 40, null, { react: ['🎉'] }],
    ['sofia_hacks', 'Had my first mock yesterday. Feedback: slow down and clarify requirements before coding. Great advice.', 12, null, { react: ['💡'] }],
    ['vikram_cp', 'Clarifying questions are half the score in many interviews.', 11, 16],
  ],
};

const MCQ_DEMO = [
  ['dsa', 'Easy', 'What is the time complexity of binary search on a sorted array of n elements?', ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'], 1, 'Each step halves the search space, giving O(log n).'],
  ['dsa', 'Easy', 'Which data structure follows the LIFO principle?', ['Queue', 'Stack', 'Heap', 'Linked list'], 1, 'A stack removes the most recently inserted element first.'],
  ['dsa', 'Easy', 'Which traversal of a binary search tree visits the keys in sorted order?', ['Preorder', 'Postorder', 'Inorder', 'Level order'], 2, 'Inorder (left, node, right) yields keys in ascending order for a BST.'],
  ['dsa', 'Medium', 'What is the worst-case time complexity of quicksort with a naive pivot choice?', ['O(n log n)', 'O(n)', 'O(n^2)', 'O(log n)'], 2, 'Consistently unbalanced partitions (e.g. an already sorted array) lead to O(n^2).'],
  ['dsa', 'Medium', 'Which algorithm finds shortest paths from one source in a graph with non-negative edge weights?', ['Dijkstra', 'Kruskal', 'Prim', 'Topological sort'], 0, "Dijkstra's algorithm greedily relaxes edges using a priority queue."],
  ['dsa', 'Easy', 'What is the average time complexity of lookup in a well-sized hash table?', ['O(n)', 'O(log n)', 'O(1)', 'O(n^2)'], 2, 'With a good hash function and load factor, lookups take constant time on average.'],
  ['dsa', 'Medium', 'Which data structure is typically used to implement BFS on a graph?', ['Stack', 'Queue', 'Priority queue', 'Hash set only'], 1, 'BFS explores level by level, which needs a FIFO queue.'],
  ['dsa', 'Medium', 'How many edges does a spanning tree of a connected graph with V vertices have?', ['V', 'V + 1', 'V - 1', 'V / 2'], 2, 'A tree on V vertices always has exactly V - 1 edges.'],
  ['dsa', 'Hard', 'What is the time complexity of building a binary heap from n elements using bottom-up heapify?', ['O(n log n)', 'O(n)', 'O(log n)', 'O(n^2)'], 1, 'The sum of sift-down costs over all levels converges to O(n).'],
  ['dsa', 'Medium', 'Which technique does the classic "0/1 Knapsack" problem rely on for an efficient solution?', ['Greedy by value', 'Dynamic programming', 'Binary search', 'Two pointers'], 1, 'Overlapping subproblems and optimal substructure make DP the standard approach.'],
  ['system-design', 'Easy', 'What is the main purpose of a load balancer?', ['Encrypt traffic', 'Distribute requests across multiple servers', 'Store session data', 'Compile code'], 1, 'It spreads incoming traffic over several backends to improve availability and throughput.'],
  ['system-design', 'Medium', 'According to the CAP theorem, during a network partition a distributed system must choose between:', ['Consistency and Availability', 'Speed and Cost', 'Latency and Throughput', 'Security and Durability'], 0, 'Under partition you can keep either consistency or availability, not both.'],
  ['system-design', 'Easy', 'What does a CDN primarily improve?', ['Database write speed', 'Delivery speed of static content to users', 'Password security', 'Compile time'], 1, 'A CDN caches content at edge locations close to users.'],
  ['system-design', 'Medium', 'Which caching strategy writes to the cache and the database at the same time?', ['Write-through', 'Write-back', 'Cache-aside', 'Read-through'], 0, 'Write-through updates both on every write, keeping them consistent at the cost of write latency.'],
  ['system-design', 'Medium', 'What is database sharding?', ['Backing up a database', 'Splitting data horizontally across multiple databases', 'Encrypting a database', 'Indexing every column'], 1, 'Sharding partitions rows across several nodes so each holds a subset of the data.'],
  ['system-design', 'Medium', 'Which HTTP method is idempotent by definition?', ['POST', 'PUT', 'PATCH (always)', 'CONNECT'], 1, 'Repeating the same PUT request leaves the resource in the same state.'],
  ['system-design', 'Hard', 'What problem does consistent hashing mainly solve?', ['Password storage', 'Minimising key remapping when nodes are added or removed', 'Sorting large files', 'TLS handshakes'], 1, 'Only a small fraction of keys move when the hash ring changes.'],
  ['system-design', 'Easy', 'What is a message queue commonly used for?', ['Asynchronous communication between services', 'Rendering CSS', 'Compiling binaries', 'Drawing charts'], 0, 'Queues decouple producers and consumers and smooth traffic spikes.'],
  ['aiml', 'Easy', 'In supervised learning, the training data contains:', ['Only inputs', 'Inputs with labelled outputs', 'Only rewards', 'Random noise'], 1, 'Each example pairs features with the correct label or target.'],
  ['aiml', 'Medium', 'Which technique helps reduce overfitting?', ['Adding more layers without limit', 'Regularization', 'Training for more epochs always', 'Removing the validation set'], 1, 'Regularization (L1/L2, dropout) penalises model complexity.'],
  ['aiml', 'Easy', 'Which activation function outputs max(0, x)?', ['Sigmoid', 'Tanh', 'ReLU', 'Softmax'], 2, 'ReLU is the Rectified Linear Unit.'],
  ['aiml', 'Medium', 'What is gradient descent used for?', ['Sorting data', 'Minimising a loss function', 'Encrypting weights', 'Splitting datasets'], 1, 'It iteratively moves parameters against the gradient of the loss.'],
  ['aiml', 'Medium', 'Which metric is the harmonic mean of precision and recall?', ['Accuracy', 'F1 score', 'AUC', 'MSE'], 1, 'F1 = 2PR / (P + R).'],
  ['aiml', 'Hard', 'In the Transformer architecture, what mechanism lets each token weigh other tokens in the sequence?', ['Convolution', 'Self-attention', 'Max pooling', 'Recurrence'], 1, 'Self-attention computes pairwise relevance between all tokens.'],
  ['aiml', 'Easy', 'Which algorithm is commonly used for unsupervised clustering?', ['K-means', 'Linear regression', 'Logistic regression', 'Naive Bayes'], 0, 'K-means groups unlabelled points around k centroids.'],
  ['aptitude', 'Easy', 'What is 15% of 200?', ['20', '25', '30', '35'], 2, '0.15 x 200 = 30.'],
  ['aptitude', 'Easy', 'What comes next in the series 2, 4, 8, 16, ...?', ['24', '30', '32', '36'], 2, 'Each term doubles: 16 x 2 = 32.'],
  ['aptitude', 'Medium', 'A train 120 m long passes a pole in 6 seconds. What is its speed?', ['10 m/s', '15 m/s', '20 m/s', '25 m/s'], 2, 'Speed = distance / time = 120 / 6 = 20 m/s.'],
  ['aptitude', 'Medium', 'If 5 workers finish a job in 12 days, how many days will 10 workers need (same rate)?', ['3', '6', '8', '24'], 1, 'Work is inversely proportional to workers: 12 x 5 / 10 = 6 days.'],
  ['aptitude', 'Easy', 'What is the next prime number after 7?', ['9', '10', '11', '13'], 2, '8, 9 and 10 are composite; 11 is prime.'],
  ['aptitude', 'Medium', 'The average of 4 numbers is 15. If three of them sum to 40, what is the fourth number?', ['15', '20', '25', '30'], 1, 'Total = 4 x 15 = 60; 60 - 40 = 20.'],
  ['aptitude', 'Hard', 'In how many ways can the letters of the word "CODE" be arranged?', ['12', '16', '24', '48'], 2, '4 distinct letters give 4! = 24 arrangements.'],
];

// Extra chat history: reply indexes in CHAT_MORE point into its own array, so shift them past the existing messages.
for (const [room, extra] of Object.entries(CHAT_MORE)) {
  const base = CHAT_MESSAGES[room] || (CHAT_MESSAGES[room] = []);
  const offset = base.length;
  base.push(...extra.map(([k, t, h, r, x]) => [k, t, h, r === null || r === undefined ? null : r + offset, ...(x ? [x] : [])]));
}

const CHAT_ROOMS_DEMO = [
  { name: 'General', description: 'Say hi, share progress and chat with fellow coders.', type: 'general' },
  { name: 'Help & Doubts', description: 'Stuck on a problem? Ask here.', type: 'help' },
  { name: 'DSA Discussion', description: 'Algorithms, data structures and interview prep.', type: 'general' },
  { name: 'Contest Lounge', description: 'Talk about contests once they have ended. No spoilers during live rounds.', type: 'contest' },
  { name: 'Interview Prep', description: 'Mock interviews, experiences and prep resources.', type: 'interview' },
];

const AVATAR_THEMES = ['monokai', 'github', 'dracula', 'monokai'];

async function seedMcq(adminId, log) {
  let q = 0;
  await pmap(MCQ_DEMO, 8, async ([domain, difficulty, question, opts, correct, explanation]) => {
    await MCQQuestion.findOneAndUpdate(
      { question, isDemo: true },
      {
        $set: {
          question, domain, difficulty, explanation, isDemo: true, isActive: true,
          options: opts.map((text, i) => ({ text, isCorrect: i === correct })),
          tags: [domain, 'demo'],
        },
        $setOnInsert: { createdBy: adminId },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    q += 1;
  });
  log(`   ${q} Rapid Fire MCQ questions upserted`);
  const docs = await MCQQuestion.find({ isDemo: true }).select('_id domain options').lean();
  return docs.map((d) => ({ _id: d._id, domain: d.domain, correct: Math.max(0, d.options.findIndex((o) => o.isCorrect)) }));
}

async function seedChat({ adminId, userIds, voterPool, log }) {
  const rnd = makeRng('chat');
  const now = Date.now();
  let total = 0;
  const reactorsFor = (n) => shuffled(rnd, voterPool).slice(0, n);
  for (const r of CHAT_ROOMS_DEMO) {
    const room = await ChatRoom.findOneAndUpdate(
      { name: r.name, isDemo: true },
      {
        $set: { ...r, isPrivate: false, isDemo: true, participants: voterPool, admins: [adminId] },
        $setOnInsert: { createdBy: adminId, lastActivity: new Date() },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    await Message.collection.deleteMany({ room: room._id, isDemo: true });
    const spec = CHAT_MESSAGES[r.name] || [];
    const ids = spec.map(() => oid());
    const docs = spec.map(([key, text, hoursAgo, replyIdx, extra = {}], i) => {
      const at = new Date(now - hoursAgo * 3600 * 1000 - Math.floor(rnd() * 40) * 60000);
      return {
        _id: ids[i], content: text, sender: userIds[key], room: room._id,
        type: extra.type || 'text', ...(extra.language ? { language: extra.language } : {}),
        isEdited: false, ...(replyIdx !== null && replyIdx !== undefined ? { replyTo: ids[replyIdx] } : {}),
        reactions: (extra.react || []).flatMap((emoji, k) => reactorsFor(1 + ((i + k) % 3)).map((u) => ({ _id: oid(), user: u, emoji }))),
        readBy: [], isDemo: true, createdAt: at, updatedAt: at, __v: 0,
      };
    });
    if (docs.length) await Message.collection.insertMany(docs);
    total += docs.length;
    const count = await Message.collection.countDocuments({ room: room._id });
    const last = await Message.collection.find({ room: room._id }).sort({ createdAt: -1 }).limit(1).project({ createdAt: 1 }).toArray();
    await ChatRoom.updateOne({ _id: room._id }, { $set: { messageCount: count, lastActivity: last[0]?.createdAt || new Date() } });
  }
  log(`   ${CHAT_ROOMS_DEMO.length} chat rooms with ${total} messages upserted`);
  return { chatRooms: CHAT_ROOMS_DEMO.length, chatMessages: total };
}

// ---------------------------------------------------------------------------
// v2 COMMUNITY EXTRAS: follows, notifications, lists, favorites, notes, a report
// Written through raw collections so this file does not depend on those models.
// Every record carries isDemo: true; removal also sweeps anything tied to demo users/problems.
// ---------------------------------------------------------------------------
const V2_COLLECTIONS = ['follows', 'notifications', 'problemlists', 'problemnotes', 'reviewitems', 'studyplanenrollments', 'reports'];
const col = (name) => mongoose.connection.collection(name);

const DEMO_LISTS = [
  { owner: 'aakash', name: 'Before my onsite', description: 'Must-revise problems for the final round. One pass every evening.', isPublic: false,
    problems: ['Two Sum', 'Trapping Rain Water', 'Merge Intervals', 'Course Schedule', 'Edit Distance', 'Top K Frequent Elements'] },
  { owner: 'aakash', name: 'Weekend DP grind', description: 'Dynamic programming, easiest to hardest. Do them in order.', isPublic: true,
    problems: ['Climbing Stairs', 'Maximum Subarray', 'Coin Change', 'Edit Distance'] },
  { owner: 'ananya_gm', name: 'Hard problems that taught me the most', description: 'Each one changed how I think about a pattern. Solve without hints first.', isPublic: true,
    problems: ['Trapping Rain Water', 'Edit Distance', 'Course Schedule', 'Daily Temperatures', 'Product of Array Except Self'] },
  { owner: 'priya', name: 'Sliding window, all of it', description: 'Every window problem on the platform, in the order I would teach them.', isPublic: true,
    problems: ['Longest Substring Without Repeating Characters', 'Best Time to Buy and Sell Stock', 'Maximum Subarray'] },
];

// more public lists from the wider community
DEMO_LISTS.push(...LISTS_MORE);

const DEMO_NOTES = [
  ['Two Sum', `## Key idea\nStore \`value -> index\` in a hash map while scanning. For each \`x\`, check whether \`target - x\` is already in the map.\n\n- O(n) time, O(n) space\n- Check **before** inserting, so the same element is never used twice\n\n**Mistake I made:** returning values instead of indices.`],
  ['Trapping Rain Water', `Water at i = min(maxLeft[i], maxRight[i]) - height[i].\n\nTwo pointers version: move the side with the **smaller** max, because that side bounds the water.\n\n\`\`\`cpp\nwhile (l < r) {\n  if (h[l] < h[r]) { lmax = max(lmax, h[l]); ans += lmax - h[l]; l++; }\n  else { rmax = max(rmax, h[r]); ans += rmax - h[r]; r--; }\n}\n\`\`\``],
  ['Edit Distance', `dp[i][j] = edits to turn a[0..i) into b[0..j).\n\n- same char: dp[i-1][j-1]\n- else 1 + min(insert dp[i][j-1], delete dp[i-1][j], replace dp[i-1][j-1])\n\nRolling array brings space down to O(min(m, n)). Re-solve this one in a week.`],
];

async function seedCommunityExtras({ userIds, problemIds, log }) {
  const now = new Date();
  const demoKeys = USERS.filter((u) => u.role === 'user').map((u) => u.key).filter((k) => userIds[k]);
  const id = (k) => userIds[k];
  const out = { follows: 0, notifications: 0, lists: 0, notes: 0, favorites: 0, reports: 0 };

  // -- follows: a small, believable graph (everyone follows a few people; the strongest players are followed most)
  const follows = col('follows');
  await follows.deleteMany({ isDemo: true });
  const pairs = new Set();
  const n = demoKeys.length;
  demoKeys.forEach((k, i) => {
    const k2 = 3 + (i % 5);
    for (let j = 1; j <= k2; j++) pairs.add(`${k}>${demoKeys[(i + j * 2) % n]}`);
    if (k !== 'ananya_gm' && userIds.ananya_gm) pairs.add(`${k}>ananya_gm`);
  });
  ['priya', 'rahul', 'sneha', 'ananya_gm', 'vikram_cp'].forEach((k) => userIds[k] && pairs.add(`${k}>aakash`));
  const followDocs = [...pairs].map((p, i) => {
    const [a, b] = p.split('>');
    return a === b ? null : { follower: id(a), following: id(b), isDemo: true, createdAt: daysAgo(2 + (i * 7) % 90), updatedAt: daysAgo(2 + (i * 7) % 90) };
  }).filter(Boolean);
  if (followDocs.length) {
    const r = await follows.bulkWrite(followDocs.map((d) => ({ updateOne: { filter: { follower: d.follower, following: d.following }, update: { $setOnInsert: d }, upsert: true } })), { ordered: false });
    out.follows += r.upsertedCount;
  }

  // -- lists + favorites + notes
  const lists = col('problemlists');
  await lists.deleteMany({ isDemo: true });
  for (const l of DEMO_LISTS) {
    if (!id(l.owner)) continue;
    const probs = l.problems.map((t, i) => problemIds[t] && { problem: problemIds[t], addedAt: daysAgo(30 - i) }).filter(Boolean);
    if (!probs.length) continue;
    await lists.insertOne({ owner: id(l.owner), name: l.name, description: l.description, isPublic: l.isPublic, problems: probs, forkedFrom: null, isDemo: true, createdAt: daysAgo(31), updatedAt: daysAgo(3) });
    out.lists++;
  }
  const favs = ['Two Sum', 'Merge Intervals', 'Course Schedule', 'Trapping Rain Water'].map((t) => problemIds[t]).filter(Boolean);
  if (id('aakash') && favs.length) {
    await User.updateOne({ _id: id('aakash') }, { $addToSet: { bookmarkedProblems: { $each: favs } } });
    out.favorites = favs.length;
  }
  const notes = col('problemnotes');
  for (const [title, content] of DEMO_NOTES) {
    if (!problemIds[title] || !id('aakash')) continue;
    await notes.updateOne(
      { user: id('aakash'), problem: problemIds[title] },
      { $set: { content, isDemo: true, updatedAt: daysAgo(4) }, $setOnInsert: { createdAt: daysAgo(20) } },
      { upsert: true },
    );
    out.notes++;
  }

  // -- aakash_dev is 4 days into the interview crash course
  if (id('aakash')) {
    await col('studyplanenrollments').updateOne(
      { user: id('aakash'), slug: 'interview-crash-course' },
      { $setOnInsert: { user: id('aakash'), slug: 'interview-crash-course', startedAt: daysAgo(3), isDemo: true, createdAt: daysAgo(3), updatedAt: daysAgo(3) } },
      { upsert: true },
    );
  }

  // -- a mention comment so the mention notification points at real text
  const aakashPost = id('aakash') && await Discussion.collection.findOne({ author: id('aakash'), isDemo: true }, { sort: { createdAt: -1 } });
  const otherPost = id('aakash') && await Discussion.collection.findOne({ author: { $nin: [id('aakash')] }, isDemo: true, 'comments.0': { $exists: true } }, { sort: { createdAt: -1 } });
  let mentionCommentId = null;
  if (otherPost && id('priya')) {
    const text = '@aakash_dev your roadmap post helped me here. The hash map trick finally clicked after reading it.';
    const existing = (otherPost.comments || []).find((c) => c.content === text);
    if (existing) mentionCommentId = existing._id;
    else {
      mentionCommentId = new mongoose.Types.ObjectId();
      await Discussion.collection.updateOne({ _id: otherPost._id }, { $push: { comments: { _id: mentionCommentId, content: text, author: id('priya'), upvotes: [id('rahul')].filter(Boolean), downvotes: [], createdAt: daysAgo(0, -5) } } });
    }
  }

  // -- notifications (mostly for aakash_dev, so the demo login has a lively bell)
  const notifs = col('notifications');
  await notifs.deleteMany({ isDemo: true });
  const N = [];
  const add = (doc) => N.push({ count: 1, read: false, isDemo: true, updatedAt: doc.createdAt, ...doc });
  if (id('aakash')) {
    const me = id('aakash');
    if (aakashPost) {
      const c = (aakashPost.comments || []).filter((x) => x.author && !x.author.equals(me)).slice(-1)[0];
      if (c) {
        const who = USERS.find((u) => userIds[u.key] && userIds[u.key].equals(c.author));
        add({ recipient: me, actor: c.author, type: 'comment', discussion: aakashPost._id, commentId: c._id, message: `${who ? who.username : 'Someone'} commented on your post "${aakashPost.title}"`, link: `/top/${aakashPost._id}#comment-${c._id}`, createdAt: daysAgo(0, -2) });
      }
      const ups = (aakashPost.upvotes || []).filter((u) => !u.equals(me));
      if (ups.length) {
        const who = USERS.find((u) => userIds[u.key] && userIds[u.key].equals(ups[0]));
        add({ recipient: me, actor: ups[0], actors: ups, type: 'upvote', discussion: aakashPost._id, commentId: null, count: ups.length, message: `${who ? who.username : 'Someone'}${ups.length > 1 ? ` and ${ups.length - 1} others` : ''} upvoted your post "${aakashPost.title}"`, link: `/top/${aakashPost._id}`, createdAt: daysAgo(0, -7) });
      }
    }
    if (otherPost && mentionCommentId) add({ recipient: me, actor: id('priya'), type: 'mention', discussion: otherPost._id, commentId: mentionCommentId, message: `priya_codes mentioned you in "${otherPost.title}"`, link: `/top/${otherPost._id}#comment-${mentionCommentId}`, createdAt: daysAgo(0, -5) });
    ['ananya_gm', 'vikram_cp', 'rahul', 'sneha'].filter((k) => id(k)).forEach((k, i) => {
      const u = USERS.find((x) => x.key === k);
      add({ recipient: me, actor: id(k), type: 'follow', message: `${u.username} started following you`, link: `/profile/${u.username}`, read: i > 1, createdAt: daysAgo(1 + i * 3) });
    });
    const meDoc = await User.findById(me).select('contestHistory').lean();
    const lastContest = (meDoc?.contestHistory || []).slice().sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    if (lastContest) {
      const delta = lastContest.ratingChange || 0;
      add({ recipient: me, type: 'contest', contest: lastContest.contest, message: `Contest results are out: rank #${lastContest.rank}, rating ${delta >= 0 ? '+' : ''}${delta}`, link: '/contest', read: true, createdAt: new Date(new Date(lastContest.date).getTime() + 3 * 3600 * 1000) });
    }
    add({ recipient: me, type: 'system', message: 'New: study plans, lists, a review queue and a following feed. Take a look!', link: '/study-plans', createdAt: daysAgo(0, -1) });
  }
  if (N.length) { await notifs.insertMany(N); out.notifications = N.length; }

  // -- one open report so the admin moderation queue has something to review
  const reports = col('reports');
  await reports.deleteMany({ isDemo: true });
  const general = await Discussion.collection.findOne({ isDemo: true, problem: { $exists: false }, 'comments.1': { $exists: true } }, { sort: { createdAt: 1 } });
  if (general && id('rahul')) {
    const target = general.comments.find((c) => c.author && !c.author.equals(id('rahul')));
    if (target) {
      await reports.insertOne({ reporter: id('rahul'), targetType: 'comment', discussion: general._id, commentId: target._id, targetUser: target.author, reason: 'off-topic', details: 'This reply is about a different problem than the thread. Maybe move it?', status: 'open', isDemo: true, createdAt: daysAgo(0, -3), updatedAt: daysAgo(0, -3) });
      out.reports = 1;
    }
  }
  log(`   v2 extras: ${JSON.stringify(out)}`);
  return out;
}

async function removeCommunityExtras(demoUserIds, demoProblemIds) {
  const r = {};
  const u = { $in: demoUserIds };
  const p = { $in: demoProblemIds };
  const demoDiscussionIds = (await Discussion.collection.find({ isDemo: true }, { projection: { _id: 1 } }).toArray()).map((d) => d._id);
  r.follows = (await col('follows').deleteMany({ $or: [{ isDemo: true }, { follower: u }, { following: u }] })).deletedCount;
  r.notifications = (await col('notifications').deleteMany({ $or: [{ isDemo: true }, { recipient: u }, { actor: u }, { discussion: { $in: demoDiscussionIds } }, { problem: p }] })).deletedCount;
  r.problemLists = (await col('problemlists').deleteMany({ $or: [{ isDemo: true }, { owner: u }] })).deletedCount;
  await col('problemlists').updateMany({ 'problems.problem': p }, { $pull: { problems: { problem: p } } }); // real users' lists keep their real problems
  r.problemNotes = (await col('problemnotes').deleteMany({ $or: [{ isDemo: true }, { user: u }, { problem: p }] })).deletedCount;
  r.reviewItems = (await col('reviewitems').deleteMany({ $or: [{ user: u }, { problem: p }] })).deletedCount;
  r.studyPlanEnrollments = (await col('studyplanenrollments').deleteMany({ $or: [{ isDemo: true }, { user: u }] })).deletedCount;
  r.reports = (await col('reports').deleteMany({ $or: [{ isDemo: true }, { reporter: u }, { targetUser: u }, { discussion: { $in: demoDiscussionIds } }] })).deletedCount;
  await User.updateMany({ bookmarkedProblems: p }, { $pull: { bookmarkedProblems: p } });
  return r;
}

export async function seedDemoData({ includeDemoAdmin = true, ownerId = null, log = console.log } = {}) {
  if (!includeDemoAdmin && !ownerId) throw new Error('ownerId is required when includeDemoAdmin is false');
  const t0 = Date.now();

  // ---- users: resolve documents (and _ids) first so generated history can reference everybody
  const userIds = {};
  const docs = {};
  const isNewUser = {};
  const existingUsers = new Map((await User.find({ email: { $in: USERS.map((u) => u.email) } })).map((d) => [d.email, d]));
  for (const u of USERS) {
    if (u.key === 'admin' && !includeDemoAdmin) continue; // never create/modify the demo admin on the web path
    let doc = existingUsers.get(u.email) || null;
    isNewUser[u.key] = !doc;
    if (!doc) doc = new User({ email: u.email });
    docs[u.key] = doc;
    userIds[u.key] = doc._id;
  }
  const voterPool = USERS.filter((u) => u.role === 'user').map((u) => userIds[u.key]); // demo users only (never the real owner)
  if (!includeDemoAdmin) userIds.admin = ownerId; // content "owned by the demo admin" belongs to the real admin
  const adminId = userIds.admin;

  // ---- problems (keyed by serialNumber + title)
  const problemIds = {};
  const problemsOut = [];
  const probs = {};
  const existingProblems = new Map((await Problem.find({ serialNumber: { $in: PROBLEMS.map((p) => p.serialNumber) } })).map((d) => [d.serialNumber, d]));
  const savedProblems = await pmap(PROBLEMS, 8, async (p) => {
    const data = buildProblemDoc(p, adminId);
    let doc = existingProblems.get(p.serialNumber) || null;
    if (doc && doc.title !== p.title) {
      log(`   skipped "${p.title}": serialNumber ${p.serialNumber} belongs to a non-demo problem`);
      return null;
    }
    const isNew = !doc;
    if (!doc) doc = new Problem();
    else data.createdBy = doc.createdBy; // keep existing owner of an already-loaded demo problem
    doc.set(data);
    await doc.save();
    // The problem list defaults to newest-first. Back-date the demo set so that it reads in
    // serial order (#9001 Two Sum first) and anything an admin adds later still lands on top.
    await Problem.collection.updateOne({ _id: doc._id }, { $set: { createdAt: new Date(Date.now() - 120 * 86400000 - (p.serialNumber - 9001) * 3600000) } });
    if (isNew) log(`   problem created: #${p.serialNumber} ${p.title}`);
    return { p, doc };
  });
  for (const r of savedProblems) {
    if (!r) continue;
    const { p, doc } = r;
    problemIds[p.title] = doc._id;
    probs[p.title] = { id: doc._id, difficulty: p.difficulty, tags: p.tags, serial: p.serialNumber };
    problemsOut.push({ id: String(doc._id), title: p.title, difficulty: p.difficulty });
  }
  log(`   ${problemsOut.length} problems upserted`);

  // ---- rapid fire questions (needed by the generated Rapid Fire games)
  const mcq = await seedMcq(adminId, log);

  // ---- contest ids (stable across re-seeds)
  await Contest.collection.deleteMany({ isDemo: true, name: { $in: LEGACY_CONTEST_NAMES } });
  const existingContests = await Contest.collection.find({ isDemo: true, name: { $in: ALL_CONTEST_NAMES } }).project({ _id: 1, name: 1 }).toArray();
  const contestIds = {};
  for (const n of ALL_CONTEST_NAMES) contestIds[n] = existingContests.find((c) => c.name === n)?._id || oid();

  // ---- the generated world (submissions, ratings, contests, games ...)
  const genUsers = USERS.filter((u) => u.role === 'user').map((u) => ({
    key: u.key, id: userIds[u.key], username: u.username, ratings: u.ratings, coins: u.coins, gen: GEN[u.key],
  }));
  const world = buildWorld({ users: genUsers, probs, contestIds, mcq });

  // ---- save users
  // a real person may already own a demo username: keep the demo email, pick a unique demo username
  const takenNames = new Set((await User.find({ username: { $in: USERS.map((u) => u.username) }, email: { $nin: USERS.map((u) => u.email) } }).select('username').lean()).map((x) => x.username));
  // bcrypt is slow on a small server: hash each distinct demo password once and write the hashes
  // directly after the saves (the model's pre-save hook would hash an assigned value again)
  const pwHash = new Map();
  for (const u of USERS) if (!pwHash.has(u.password)) pwHash.set(u.password, await bcrypt.hash(u.password, 10));
  const saveUser = async (u) => {
    const doc = docs[u.key];
    const username = takenNames.has(u.username) ? `${u.username.slice(0, 14)}_demo` : u.username;
    doc.username = username;
    doc.role = u.role === 'admin' ? 'admin' : 'user';
    if (!doc.password) doc.password = pwHash.get(u.password); // satisfies validation; replaced with the same hash below
    doc.profile = u.profile;
    doc.coins = u.coins;
    doc.isVerified = true;
    const w = world.perUser[u.key];
    if (w) {
      const stats = { ...w.stats };
      if (!stats.lastSubmissionDate) delete stats.lastSubmissionDate;
      doc.stats = stats;
      doc.ratings = { ...u.ratings };
      doc.latestForm = w.latestForm;
      doc.submissions = w.submissions;
      doc.solvedProblems = w.solvedProblems;
      doc.bookmarkedProblems = w.bookmarkedProblems;
      doc.topicProgress = w.topicProgress;
      doc.badges = w.badges;
      doc.recentActivities = w.recentActivities;
      doc.contestHistory = w.contestHistory;
      doc.gameHistory = w.gameHistory;
      doc.rapidFireHistory = w.rapidFireHistory;
      doc.recentGameForm = w.recentGameForm;
      doc.solvedPOTD = w.solvedPOTD;
      doc.preferences = { preferredLanguage: w.preferredLanguage, darkMode: true, notifications: true, editorFontSize: 14, theme: AVATAR_THEMES[hash32(u.key) % AVATAR_THEMES.length] };
    } else {
      doc.stats = { ...(doc.stats?.toObject?.() || {}), ...u.stats };
      doc.ratings = { ...(doc.ratings?.toObject?.() || {}), ...u.ratings };
      doc.latestForm = ['W', 'W', 'L', 'W', 'D'];
    }
    await doc.save();
    return { username: doc.username, email: doc.email, role: doc.role };
  };
  const todo = USERS.filter((u) => docs[u.key]);
  const usersOut = await pmap(todo, 10, saveUser);
  log(`   ${usersOut.length} demo users upserted (${Object.values(isNewUser).filter(Boolean).length} new)`);
  // "Joined <month>" on profiles: date each demo account a little before its first recorded activity
  // (raw collection write: Mongoose timestamps would otherwise pin createdAt to the first seed run).
  await User.collection.bulkWrite(todo.map((u) => {
    const w = world.perUser[u.key];
    const dates = w ? [...w.submissions, ...w.contestHistory, ...w.gameHistory, ...w.rapidFireHistory].map((x) => +new Date(x.date)).filter(Boolean) : [];
    const first = dates.length ? Math.min(...dates) : Date.now() - 200 * DAY;
    return { updateOne: { filter: { _id: userIds[u.key] }, update: { $set: { password: pwHash.get(u.password), createdAt: new Date(first - (3 + hash32(u.key) % 25) * DAY) } } } };
  }));

  // keep the problems' solvedBy list consistent with the generated solves
  const solvers = {};
  for (const u of genUsers) for (const t of world.perUser[u.key].solvedTitles) (solvers[t] ||= []).push(u.id);
  await Problem.bulkWrite(Object.entries(problemIds).map(([title, id]) => ({ updateOne: { filter: { _id: id }, update: { $set: { solvedBy: solvers[title] || [] } } } })));

  // ---- discussions
  let linked = 0;
  let seed = 0;
  const approachSpec = (t) => APPROACHES[t] || APPROACHES_MORE[t] || APPROACHES_EXTRA[t];
  const approachList = PROBLEMS.filter((p) => approachSpec(p.title) && problemIds[p.title]);
  const discussionDocs = [];
  for (let idx = 0; idx < approachList.length; idx++) {
    const p = approachList[idx];
    const spec = approachSpec(p.title);
    seed += 3;
    const age = spec.age || (16 + idx * 13);
    const comments = spec.age
      ? buildComments(spec.comments.map(([k, t, u, d, off]) => [k, t, u, d, Math.max(age - off, 0.3)]), userIds, seed, voterPool)
      : buildComments(spec.comments, userIds, seed, voterPool);
    discussionDocs.push({
      title: approachTitle(p.title),
      content: spec.intro,
      author: adminId,
      tags: ['approaches', ...p.tags.map((t) => t.toLowerCase())],
      problem: problemIds[p.title],
      upvotes: pickVoters(voterPool, 3 + (seed % 6), seed, [adminId]),
      downvotes: [],
      comments,
      isPinned: false,
      isLocked: false,
      createdAt: daysAgo(age),
    });
    linked++;
  }

  for (const g of GENERAL_ALL) {
    seed += 2;
    const author = userIds[g.author];
    discussionDocs.push({
      title: g.title, content: g.content, author, tags: g.tags,
      upvotes: pickVoters(voterPool, g.up, seed, [author]),
      downvotes: pickVoters(voterPool.filter((id) => !id.equals(author)).reverse(), g.down, seed + 1, [author]),
      comments: buildComments(g.comments, userIds, seed, voterPool),
      isPinned: !!g.pinned, isLocked: false, createdAt: daysAgo(g.days),
    });
  }
  await pmap(discussionDocs, 8, upsertDiscussion);
  log(`   ${linked} "Approaches & Insights" and ${GENERAL_ALL.length} general discussions upserted`);

  // ---- announcements (matched by fixed title so CLI- and web-seeded copies never duplicate)
  await pmap(ANNOUNCEMENTS_DEMO, 6, async (a) => {
    const created = daysAgo(a.ageDays);
    const doc = {
      title: a.title, content: a.content, type: a.type, priority: a.priority, pinned: a.pinned, tags: a.tags,
      imageUrl: '', link: a.link || '', expiresAt: a.expiresInDays ? daysAgo(-a.expiresInDays) : null,
      visibleToRoles: ['user', 'admin'], isActive: true, isDemo: true, createdBy: adminId,
      contestId: a.contest ? contestIds[UPCOMING_EXTRA.name] : null, acknowledgedBy: [],
    };
    await Announcement.collection.updateOne(
      { title: a.title, isDemo: true },
      { $set: { ...doc, updatedAt: created }, $setOnInsert: { createdAt: created, __v: 0 } },
      { upsert: true },
    );
  });
  log(`   ${ANNOUNCEMENTS_DEMO.length} announcements upserted`);

  // ---- contests
  const now = Date.now();
  const contestBase = (extra) => ({
    bannerImage: '', leaderboardVisible: true, freezeTime: 0, editorial: '', rules: CONTEST_RULES,
    allowedLanguages: ['cpp', 'python', 'java', 'c'], createdBy: adminId, isPublic: true, password: '',
    ratingsFinalized: false, isDemo: true, __v: 0, ...extra,
  });
  const contestDocs = [];
  const probList = (titles) => gradeTitle(titles, probs);
  contestDocs.push(contestBase({
    _id: contestIds[CONTEST_NAMES[0]], name: CONTEST_NAMES[0], status: 'ongoing',
    description: 'Long-format round: three problems, five and a half hours. No rush, so polish your solutions and aim for clean code.',
    startTime: new Date(now - 30 * 60 * 1000), endTime: new Date(now + 5 * 3600 * 1000), duration: 330,
    problems: probList(['Two Sum', 'Merge Intervals', 'Coin Change']), participants: world.live.participants,
    createdAt: daysAgo(3), updatedAt: new Date(),
  }));
  contestDocs.push(contestBase({
    _id: contestIds[CONTEST_NAMES[1]], name: CONTEST_NAMES[1], status: 'upcoming',
    description: 'This month\'s challenge: three classic interview problems in two hours. Rated for everyone.',
    startTime: new Date(now + 3 * DAY), endTime: new Date(now + 3 * DAY + 2 * 3600 * 1000), duration: 120,
    problems: probList(['Longest Substring Without Repeating Characters', 'Number of Islands', 'Trapping Rain Water']),
    participants: world.upcomingMonthly.participants, createdAt: daysAgo(5), updatedAt: new Date(),
  }));
  contestDocs.push(contestBase({
    _id: contestIds[UPCOMING_EXTRA.name], name: UPCOMING_EXTRA.name, status: 'upcoming',
    description: 'The next weekly rated contest: four problems from warm-up to hard. Register now!',
    startTime: new Date(now + UPCOMING_EXTRA.startDays * DAY), endTime: new Date(now + UPCOMING_EXTRA.startDays * DAY + UPCOMING_EXTRA.duration * 60000), duration: UPCOMING_EXTRA.duration,
    problems: probList(UPCOMING_EXTRA.titles), participants: world.upcomingWeekly.participants, createdAt: daysAgo(2), updatedAt: new Date(),
  }));
  for (const c of world.contests) {
    contestDocs.push(contestBase({
      _id: contestIds[c.def.name], name: c.def.name, status: 'ended', ratingsFinalized: true,
      description: c.description, editorial: c.editorial, startTime: new Date(c.startTs), endTime: new Date(c.endTs), duration: c.def.duration,
      problems: c.problems, participants: c.participants, createdAt: new Date(c.createdTs), updatedAt: new Date(c.endTs),
    }));
  }
  await Contest.collection.bulkWrite(contestDocs.map((d) => ({ replaceOne: { filter: { _id: d._id }, replacement: d, upsert: true } })));
  log(`   ${contestDocs.length} contests upserted (${world.contests.length} past, 1 live, 2 upcoming)`);

  // ---- problem of the day: today (kept if it exists) + a week of history
  const nowD = new Date();
  const potdDate = new Date(nowD.getUTCFullYear(), nowD.getUTCMonth(), nowD.getUTCDate(), 0, 0, 0, 0);
  const potdTitle = 'Coin Change';
  const existingPotd = await ProblemOfTheDay.findOne({ date: potdDate });
  if (!existingPotd && problemIds[potdTitle]) {
    await ProblemOfTheDay.create({ problem: problemIds[potdTitle], date: potdDate, isActive: true });
    log(`   problem of the day set: ${potdTitle}`);
  } else {
    log('   problem of the day already exists for today - left untouched');
  }
  const demoIdSet = new Set(Object.values(problemIds).map(String));
  let potdHistory = 0;
  await pmap(world.potdDays, 7, async (h) => {
    const ex = await ProblemOfTheDay.findOne({ date: h.date });
    if (!ex) { await ProblemOfTheDay.create({ problem: problemIds[h.title], date: h.date, isActive: true, solvedCount: h.solvedCount }); potdHistory++; }
    else if (demoIdSet.has(String(ex.problem))) { ex.problem = problemIds[h.title]; ex.solvedCount = h.solvedCount; await ex.save(); potdHistory++; }
  });
  log(`   ${potdHistory} past problem-of-the-day entries ensured`);

  // ---- finished 1v1 games and rapid fire games (raw collections: flagged isDemo)
  await Game.collection.deleteMany({ isDemo: true });
  const rndG = makeRng('gamedocs');
  const gameDocs = world.games.map((m, i) => {
    const winnerId = m.sA === 1 ? m.a.id : m.sA === 0 ? m.b.id : null;
    const start = new Date(m.ts), end = new Date(m.ts + (6 + Math.floor(rndG() * 10)) * 60000);
    const player = (me, other, before, after, won, draw) => ({
      user: me.id, usernameSnapshot: me.username, avatarSnapshot: '', status: 'finished', code: '',
      language: me.gen.langs[0], score: won ? 100 : draw ? 100 : 0, testCasesPassed: won || draw ? 6 : 1 + Math.floor(rndG() * 5), totalTestCases: 6,
      submissionTime: end, runtime: 10 + Math.floor(rndG() * 90), memory: 4 + Math.floor(rndG() * 20), ratingBefore: before, ratingAfter: after,
      verdict: won || draw ? 'accepted' : 'wrong',
    });
    return {
      roomId: `demo-game-${i + 1}`, gameMode: 'random', problem: probs[m.problem].id, timeLimit: 15, languageLock: null,
      startTime: start, endTime: end, duration: Math.round((end - start) / 60000), createdAt: start, updatedAt: end, status: 'finished',
      players: [player(m.a, m.b, m.aBefore, m.aAfter, m.sA === 1, m.sA === 0.5), player(m.b, m.a, m.bBefore, m.bAfter, m.sA === 0, m.sA === 0.5)],
      ...(winnerId ? { winner: winnerId } : {}), result: winnerId ? 'win' : 'draw',
      submissionHistory: [], flaggedFor: [], logs: [], isDemo: true, __v: 0,
    };
  });
  if (gameDocs.length) await Game.collection.insertMany(gameDocs);

  await RapidFireGame.collection.deleteMany({ isDemo: true });
  const rfDocs = world.rfGames.map((m, i) => {
    const start = new Date(m.ts), end = new Date(m.ts + 100 * 1000 + 30000);
    const player = (me, s, before, after, change) => {
      const idxs = shuffled(rndG, m.questionSet.map((_, k) => k));
      const correctSet = new Set(idxs.slice(0, s.correct));
      const wrongSet = new Set(idxs.slice(s.correct, s.correct + s.wrong));
      return {
        user: me.id, usernameSnapshot: me.username, avatarSnapshot: '', status: 'finished', score: s.score, correctAnswers: s.correct, wrongAnswers: s.wrong, questionsAnswered: s.answered,
        answers: m.questionSet.map((q, k) => {
          const answered = correctSet.has(k) || wrongSet.has(k);
          return { questionId: q._id, questionIndexNumber: k, questionIndex: k, isSkipped: !answered, ...(answered ? { selectedOption: correctSet.has(k) ? q.correct : (q.correct + 1) % 4, isCorrect: correctSet.has(k), timeSpent: 2 + Math.floor(rndG() * 7), answeredAt: new Date(m.ts + (k + 1) * 9000) } : {}) };
        }),
        ratingBefore: before, ratingAfter: after, ratingChange: change, joinedAt: start, finishedAt: end,
      };
    };
    const winnerId = m.sA === 1 ? m.a.id : m.sA === 0 ? m.b.id : null;
    return {
      roomId: `demo-rf-${i + 1}`, gameMode: 'random', questionSet: m.questionSet.map((q) => q._id), totalQuestions: 10, timeLimit: 10,
      startTime: start, endTime: end, duration: Math.round((end - start) / 1000), status: 'finished',
      players: [player(m.a, m.sa, m.aBefore, m.aAfter, m.da), player(m.b, m.sb, m.bBefore, m.bAfter, m.db)],
      ...(winnerId ? { winner: winnerId } : {}), result: winnerId ? 'win' : 'draw',
      questionDistribution: { dsa: 3, 'system-design': 3, aiml: 2, aptitude: 2 }, logs: [], isDemo: true, createdAt: start, updatedAt: end, __v: 0,
    };
  });
  if (rfDocs.length) await RapidFireGame.collection.insertMany(rfDocs);
  log(`   ${gameDocs.length} finished 1v1 games and ${rfDocs.length} rapid fire games inserted`);

  // ---- chat rooms + history
  const chat = await seedChat({ adminId, userIds, voterPool, log });

  // ---- v2 community extras (follows, notifications, lists, notes, favorites, a report)
  const extras = await seedCommunityExtras({ userIds, problemIds, log });

  // ---- redeem store
  if (REDEEM_DEMO.length) await RedeemItem.collection.bulkWrite(REDEEM_DEMO.map((it) => ({ updateOne: {
    filter: { name: it.name, isDemo: true },
    update: { $set: { ...it, inStock: true, isDemo: true }, $setOnInsert: { createdAt: daysAgo(40), __v: 0 } },
    upsert: true,
  } })), { ordered: false });
  log(`   ${REDEEM_DEMO.length} redeem store items upserted`);

  clearInsightCache(Object.values(problemIds));
  log(`   done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

  return {
    users: usersOut,
    problems: problemsOut,
    counts: {
      users: usersOut.length, problems: problemsOut.length, approachDiscussions: linked,
      generalDiscussions: GENERAL_ALL.length, discussions: linked + GENERAL_ALL.length,
      announcements: ANNOUNCEMENTS_DEMO.length, contests: contestDocs.length,
      mcqQuestions: mcq.length, chatRooms: chat.chatRooms, chatMessages: chat.chatMessages,
      games: gameDocs.length, rapidFireGames: rfDocs.length, redeemItems: REDEEM_DEMO.length,
      submissions: Object.values(world.perUser).reduce((a, w) => a + w.submissions.length, 0),
      follows: extras.follows, notifications: extras.notifications, problemLists: extras.lists, notes: extras.notes,
    },
  };
}

// ---------------------------------------------------------------------------
// REMOVE (demo records only, whoever owns them now)
// ---------------------------------------------------------------------------
export async function removeDemoData({ log = () => {} } = {}) {
  log('Removing demo records only...');
  const demoProblemIds = await findDemoProblemIds();
  const demoUserIds = (await User.find({ email: DEMO_EMAIL_RE }).select('_id')).map((u) => u._id);
  const r = {};
  r.discussions = (await Discussion.collection.deleteMany(demoDiscussionFilter(demoProblemIds, demoUserIds))).deletedCount;
  r.potd = (await ProblemOfTheDay.deleteMany({ problem: { $in: demoProblemIds } })).deletedCount;
  r.contests = (await Contest.collection.deleteMany({
    $or: [{ isDemo: true }, { name: { $in: [...CONTEST_NAMES, ...LEGACY_CONTEST_NAMES] }, createdBy: { $in: demoUserIds } }],
  })).deletedCount;
  r.announcements = (await Announcement.collection.deleteMany({
    $or: [{ isDemo: true }, { title: { $in: [...ANNOUNCEMENT_TITLES, ...LEGACY_ANNOUNCEMENT_TITLES] }, createdBy: { $in: demoUserIds } }],
  })).deletedCount;
  r.games = (await Game.collection.deleteMany({ isDemo: true })).deletedCount;
  r.rapidFireGames = (await RapidFireGame.collection.deleteMany({ isDemo: true })).deletedCount;
  r.redeemItems = (await RedeemItem.collection.deleteMany({ isDemo: true })).deletedCount;
  // Demo chat rooms: a room real (non-demo) users have posted in is kept and simply un-flagged, so no user messages are lost.
  const demoRoomIds = (await ChatRoom.find({ isDemo: true }).select('_id')).map((x) => x._id);
  const adoptedRooms = await Message.collection.distinct('room', { room: { $in: demoRoomIds }, isDemo: { $ne: true }, sender: { $nin: demoUserIds } });
  await ChatRoom.updateMany({ _id: { $in: adoptedRooms } }, { $set: { isDemo: false } });
  const goneRooms = demoRoomIds.filter((id) => !adoptedRooms.some((a) => a.equals(id)));
  r.chatMessages = (await Message.collection.deleteMany({ $or: [{ room: { $in: goneRooms } }, { room: { $in: demoRoomIds }, isDemo: true }] })).deletedCount;
  r.chatRooms = (await ChatRoom.deleteMany({ _id: { $in: goneRooms } })).deletedCount;
  r.mcqQuestions = (await MCQQuestion.deleteMany({ isDemo: true })).deletedCount;
  Object.assign(r, await removeCommunityExtras(demoUserIds, demoProblemIds));
  r.problems = (await Problem.deleteMany({ _id: { $in: demoProblemIds } })).deletedCount;
  r.users = (await User.deleteMany({ email: DEMO_EMAIL_RE })).deletedCount; // ONLY the demo email domain
  clearInsightCache(demoProblemIds);
  log('   removed: ' + JSON.stringify(r));
  return r;
}

// ---------------------------------------------------------------------------
// STATUS
// ---------------------------------------------------------------------------
export async function getDemoDataStatus() {
  const demoProblemIds = await findDemoProblemIds();
  const demoUserIds = (await User.find({ email: DEMO_EMAIL_RE }).select('_id')).map((u) => u._id);
  const [users, discussions] = await Promise.all([
    User.countDocuments({ email: DEMO_EMAIL_RE }),
    Discussion.collection.countDocuments({
      ...demoDiscussionFilter(demoProblemIds, demoUserIds),
    }),
  ]);
  const problems = demoProblemIds.length;
  const [mcqQuestions, chatRooms, contests, announcements, games, rapidFireGames, redeemItems] = await Promise.all([
    MCQQuestion.countDocuments({ isDemo: true }),
    ChatRoom.countDocuments({ isDemo: true }),
    Contest.collection.countDocuments({ isDemo: true }),
    Announcement.collection.countDocuments({ isDemo: true }),
    Game.collection.countDocuments({ isDemo: true }),
    RapidFireGame.collection.countDocuments({ isDemo: true }),
    RedeemItem.collection.countDocuments({ isDemo: true }),
  ]);
  return { loaded: users > 0 || problems > 0 || discussions > 0, counts: { users, problems, discussions, mcqQuestions, chatRooms, contests, announcements, games, rapidFireGames, redeemItems } };
}
