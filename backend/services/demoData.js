// Demo-data service: idempotent seeding / removal of CodeThrone demo records.
// Used by backend/seed.js (CLI) and routes/demoData.js (Admin Dashboard button).
// No DB connection handling, process.exit or top-level await here: the caller owns the connection.
import mongoose from 'mongoose';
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

export const DEMO_DOMAIN = '@demo.codethrone.dev';
export const ADMIN_PASSWORD = 'Admin@123';
export const USER_PASSWORD = 'Demo@123';
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (d, extraHours = 0) => new Date(Date.now() - d * DAY + extraHours * 3600 * 1000);

// ---------------------------------------------------------------------------
// USERS
// ---------------------------------------------------------------------------
export const USERS = [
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
// PROBLEMS  (programs read stdin and print to stdout - this is what /run and
// /submit send to Judge0: the complete source code + testCase.input as stdin)
// Each template uses %%BODY%% where the user's function body goes.
// ---------------------------------------------------------------------------
const P = (o) => o; // readability

export const PROBLEMS = [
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
    tags: ['String', 'Stack'], companies: ['Amazon', 'Facebook', 'Bloomberg', 'Microsoft'],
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
    tags: ['Array', 'Dynamic Programming'], companies: ['Amazon', 'Facebook', 'Goldman Sachs', 'Uber'],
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
    tags: ['String', 'Sliding Window', 'Hash Table', 'Two Pointers'], companies: ['Amazon', 'Google', 'Microsoft', 'Bloomberg'],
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
    tags: ['Array', 'Sorting'], companies: ['Google', 'Facebook', 'Amazon', 'Microsoft', 'Uber'],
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
    tags: ['Dynamic Programming', 'Array', 'Breadth-First Search'], companies: ['Amazon', 'Google', 'Microsoft', 'Apple'],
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
    tags: ['Graph', 'Depth-First Search', 'Breadth-First Search', 'Matrix', 'Union Find'], companies: ['Amazon', 'Microsoft', 'Facebook', 'Google'],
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
    tags: ['Array', 'Two Pointers', 'Dynamic Programming', 'Stack'], companies: ['Amazon', 'Google', 'Goldman Sachs', 'Facebook', 'Microsoft'],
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
    tags: ['general', 'roadmap', 'career'], author: 'aakash', days: 20, up: 4, down: 0, pinned: true,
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

const CONTEST_NAMES = ['CodeThrone Demo Weekly Contest (Live)', 'CodeThrone Demo Monthly Challenge (Upcoming)'];
const ANNOUNCEMENT_TITLES = ['[Demo] Welcome to CodeThrone!', '[Demo] New: Smart Hints and Community Insights'];
// Old (pre-[Demo]) titles, only ever removed when owned by a demo user.
const LEGACY_ANNOUNCEMENT_TITLES = ['Welcome to CodeThrone!', 'New: Smart Hints and Community Insights'];

const DEMO_EMAIL_RE = new RegExp(`${DEMO_DOMAIN.replace(/\./g, '\\.')}$`, 'i');
const DEMO_SERIALS = PROBLEMS.map((p) => p.serialNumber);
const DEMO_PROBLEM_TITLES = PROBLEMS.map((p) => p.title);
const DISCUSSION_TITLES = [
  ...PROBLEMS.map((p) => approachTitle(p.title)), ...GENERAL_DISCUSSIONS.map((d) => d.title),
];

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
// SEED
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// RAPID FIRE MCQ QUESTIONS + CHAT ROOMS (demo only; flagged isDemo so they are removed with the demo data)
// Rapid Fire picks 3 dsa + 3 system-design + 2 aiml + 2 aptitude questions per game.
// ---------------------------------------------------------------------------
// [domain, difficulty, question, [4 options], index of the correct option, explanation]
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

const CHAT_ROOMS_DEMO = [
  { name: 'General', description: 'Say hi, share progress and chat with fellow coders.', type: 'general' },
  { name: 'Help & Doubts', description: 'Stuck on a problem? Ask here.', type: 'help' },
  { name: 'DSA Discussion', description: 'Algorithms, data structures and interview prep.', type: 'general' },
];

async function seedRapidFireAndChatDemo(adminId, log) {
  let q = 0;
  for (const [domain, difficulty, question, opts, correct, explanation] of MCQ_DEMO) {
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
  }
  log(`   ${q} Rapid Fire MCQ questions upserted`);

  for (const r of CHAT_ROOMS_DEMO) {
    await ChatRoom.findOneAndUpdate(
      { name: r.name, isDemo: true },
      { $set: { ...r, isPrivate: false, isDemo: true }, $setOnInsert: { createdBy: adminId, admins: [adminId], lastActivity: new Date() } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
  log(`   ${CHAT_ROOMS_DEMO.length} public chat rooms upserted`);
  return { mcqQuestions: q, chatRooms: CHAT_ROOMS_DEMO.length };
}

export async function seedDemoData({ includeDemoAdmin = true, ownerId = null, log = console.log } = {}) {
  if (!includeDemoAdmin && !ownerId) throw new Error('ownerId is required when includeDemoAdmin is false');

  // ---- users
  const userIds = {};
  const usersOut = [];
  for (const u of USERS) {
    if (u.key === 'admin' && !includeDemoAdmin) continue; // never create/modify the demo admin on the web path
    let doc = await User.findOne({ email: u.email });
    const isNew = !doc;
    if (!doc) doc = new User({ email: u.email });
    doc.username = u.username;
    doc.role = u.role === 'admin' ? 'admin' : 'user';
    doc.password = u.password; // hashed by the model's pre-save hook (never pre-hash here)
    doc.profile = u.profile;
    doc.stats = { ...(doc.stats?.toObject?.() || {}), ...u.stats };
    doc.ratings = { ...(doc.ratings?.toObject?.() || {}), ...u.ratings };
    doc.coins = u.coins;
    doc.latestForm = ['W', 'W', 'L', 'W', 'D'];
    await doc.save();
    userIds[u.key] = doc._id;
    usersOut.push({ username: doc.username, email: doc.email, role: doc.role });
    log(`   user ${isNew ? 'created' : 'updated'}: ${u.email}`);
  }
  const voterPool = Object.values(userIds); // demo users only (never the real owner)
  if (!includeDemoAdmin) userIds.admin = ownerId; // content "owned by the demo admin" belongs to the real admin
  const adminId = userIds.admin;

  // ---- problems (keyed by serialNumber + title)
  const problemIds = {};
  const problemsOut = [];
  for (const p of PROBLEMS) {
    const data = buildProblemDoc(p, adminId);
    let doc = await Problem.findOne({ serialNumber: p.serialNumber });
    if (doc && doc.title !== p.title) {
      log(`   skipped "${p.title}": serialNumber ${p.serialNumber} belongs to a non-demo problem`);
      continue;
    }
    const isNew = !doc;
    if (!doc) doc = new Problem();
    else data.createdBy = doc.createdBy; // keep existing owner of an already-loaded demo problem
    doc.set(data);
    await doc.save();
    problemIds[p.title] = doc._id;
    problemsOut.push({ id: String(doc._id), title: p.title, difficulty: p.difficulty });
    log(`   problem ${isNew ? 'created' : 'updated'}: #${p.serialNumber} ${p.title}`);
  }

  // ---- discussions
  let linked = 0;
  let seed = 0;
  for (const p of PROBLEMS) {
    const spec = APPROACHES[p.title];
    if (!spec || !problemIds[p.title]) continue;
    seed += 3;
    await upsertDiscussion({
      title: approachTitle(p.title),
      content: spec.intro,
      author: adminId,
      tags: ['approaches', ...p.tags.map((t) => t.toLowerCase())],
      problem: problemIds[p.title],
      upvotes: pickVoters(voterPool, 3 + (seed % 2), seed, [adminId]),
      downvotes: [],
      comments: buildComments(spec.comments, userIds, seed, voterPool),
      isPinned: true,
      isLocked: false,
      createdAt: daysAgo(14 + (seed % 5)),
    });
    linked++;
  }
  log(`   ${linked} "Approaches & Insights" discussions upserted`);

  for (const g of GENERAL_DISCUSSIONS) {
    seed += 2;
    const author = userIds[g.author];
    await upsertDiscussion({
      title: g.title, content: g.content, author, tags: g.tags,
      upvotes: pickVoters(voterPool, g.up, seed, [author]),
      downvotes: pickVoters(voterPool.filter((id) => !id.equals(author)).reverse(), g.down, seed + 1, [author]),
      comments: buildComments(g.comments, userIds, seed, voterPool),
      isPinned: g.pinned, isLocked: false, createdAt: daysAgo(g.days),
    });
  }
  log(`   ${GENERAL_DISCUSSIONS.length} general discussions upserted (1 mentions "Two Sum" without a problem link)`);

  // ---- announcements (matched by fixed title so CLI- and web-seeded copies never duplicate)
  const announcements = [
    {
      title: ANNOUNCEMENT_TITLES[0], type: 'general', priority: 'medium', pinned: true,
      content: 'Welcome to **CodeThrone**! Solve problems, join contests, battle friends in 1v1 games and climb the leaderboard. This is demo data created by the seed script.',
      tags: ['welcome'],
    },
    {
      title: ANNOUNCEMENT_TITLES[1], type: 'feature', priority: 'high', pinned: false,
      content: 'Stuck on a problem? Use **Smart Hints** in the editor for a nudge without spoilers, and check the **Community Insights** tab on each problem to see the best approaches shared by other coders.',
      tags: ['feature', 'hints', 'community'],
    },
  ];
  for (const a of announcements) {
    await Announcement.findOneAndUpdate(
      { title: a.title, isDemo: true },
      { $set: { ...a, isDemo: true, isActive: true, visibleToRoles: ['user', 'admin'] }, $setOnInsert: { createdBy: adminId } },
      { upsert: true, new: true, setDefaultsOnInsert: true, strict: false }
    );
  }
  log(`   ${announcements.length} announcements upserted`);

  // ---- contests
  const contestProblems = (titles) => titles.filter((t) => problemIds[t]).map((t, i) => ({ problem: problemIds[t], score: 100 * (i + 1), order: i + 1 }));
  const now = Date.now();
  const contests = [
    {
      name: CONTEST_NAMES[0], status: 'ongoing',
      description: 'A live demo contest with three problems. Great for testing the contest flow.',
      startTime: new Date(now - 30 * 60 * 1000), endTime: new Date(now + 5 * 3600 * 1000), duration: 330,
      problems: contestProblems(['Two Sum', 'Merge Intervals', 'Coin Change']),
    },
    {
      name: CONTEST_NAMES[1], status: 'upcoming',
      description: 'An upcoming demo contest featuring harder problems.',
      startTime: new Date(now + 3 * DAY), endTime: new Date(now + 3 * DAY + 2 * 3600 * 1000), duration: 120,
      problems: contestProblems(['Longest Substring Without Repeating Characters', 'Number of Islands', 'Trapping Rain Water']),
    },
  ];
  for (const c of contests) {
    await Contest.findOneAndUpdate(
      { name: c.name, isDemo: true },
      {
        $set: { ...c, isDemo: true, isPublic: true, leaderboardVisible: true, allowedLanguages: ['cpp', 'python', 'java', 'c'], rules: '1. No plagiarism.\n2. Solve as many problems as you can.\n3. Ties are broken by penalty time.' },
        $setOnInsert: { createdBy: adminId },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, strict: false }
    );
  }
  log(`   ${contests.length} contests upserted`);

  // ---- problem of the day (today, UTC midnight, same convention as POTDService)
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

  const rtExtras = await seedRapidFireAndChatDemo(adminId, log);

  clearInsightCache(Object.values(problemIds));

  return {
    users: usersOut,
    problems: problemsOut,
    counts: {
      users: usersOut.length, problems: problemsOut.length, approachDiscussions: linked,
      generalDiscussions: GENERAL_DISCUSSIONS.length, discussions: linked + GENERAL_DISCUSSIONS.length,
      announcements: announcements.length, contests: contests.length,
      ...rtExtras,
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
    $or: [{ isDemo: true }, { name: { $in: CONTEST_NAMES }, createdBy: { $in: demoUserIds } }],
  })).deletedCount;
  r.announcements = (await Announcement.collection.deleteMany({
    $or: [{ isDemo: true }, { title: { $in: [...ANNOUNCEMENT_TITLES, ...LEGACY_ANNOUNCEMENT_TITLES] }, createdBy: { $in: demoUserIds } }],
  })).deletedCount;
  // Demo chat rooms: a room real (non-demo) users have posted in is kept and simply un-flagged, so no user messages are lost.
  const demoRoomIds = (await ChatRoom.find({ isDemo: true }).select('_id')).map((x) => x._id);
  const adoptedRooms = await Message.distinct('room', { room: { $in: demoRoomIds }, sender: { $nin: demoUserIds } });
  await ChatRoom.updateMany({ _id: { $in: adoptedRooms } }, { $set: { isDemo: false } });
  r.chatMessages = (await Message.deleteMany({ room: { $in: demoRoomIds.filter((id) => !adoptedRooms.some((a) => a.equals(id))) } })).deletedCount;
  r.chatRooms = (await ChatRoom.deleteMany({ isDemo: true })).deletedCount;
  r.mcqQuestions = (await MCQQuestion.deleteMany({ isDemo: true })).deletedCount;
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
  const [mcqQuestions, chatRooms] = await Promise.all([
    MCQQuestion.countDocuments({ isDemo: true }),
    ChatRoom.countDocuments({ isDemo: true }),
  ]);
  return { loaded: users > 0 || problems > 0 || discussions > 0, counts: { users, problems, discussions, mcqQuestions, chatRooms } };
}
