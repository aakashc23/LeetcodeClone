// Shared building blocks for demo data files (demoData.js and its extra content files).
export const DEMO_DOMAIN = '@demo.codethrone.dev';
export const ADMIN_PASSWORD = 'Admin@123';
export const USER_PASSWORD = 'Demo@123';

/** A demo user; key == username. Social links are deliberately fake. */
export const mkUser = (username, first, last, p, ratings, coins) => ({
  key: username, username, email: `${username}${DEMO_DOMAIN}`, password: USER_PASSWORD, role: 'user',
  profile: {
    firstName: first, lastName: last, ...p,
    github: `https://github.com/demo-${username}`, linkedIn: `https://linkedin.com/in/demo-${username}`,
  },
  ratings, coins,
});

export const P = (o) => o; // readability

// Template helpers keep the four language skeletons consistent. %%BODY%% is where the user's function body goes.
export const cppT = (sig, mainBody) =>
  `#include <bits/stdc++.h>\nusing namespace std;\n\n${sig} {\n%%BODY%%\n}\n\nint main() {\n${mainBody}\n    return 0;\n}\n`;
export const pyT = (sig, mainBody) => `import sys\n\n${sig}:\n%%BODY%%\n\ndef main():\n${mainBody}\n\nmain()\n`;
export const javaT = (sig, mainBody) =>
  `import java.util.*;\n\npublic class Main {\n    ${sig} {\n%%BODY%%\n    }\n\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n${mainBody}\n    }\n}\n`;
export const cT = (pre, sig, mainBody) => `${pre}\n\n${sig} {\n%%BODY%%\n}\n\nint main() {\n${mainBody}\n    return 0;\n}\n`;
export const C_INC = '#include <stdio.h>\n#include <stdlib.h>';
export const CPP_ARR = '    int n;\n    cin >> n;\n    vector<int> nums(n);\n    for (auto &x : nums) cin >> x;';
export const PY_ARR = '    data = sys.stdin.read().split()\n    n = int(data[0])\n    nums = list(map(int, data[1:1 + n]))';
export const JAVA_ARR = '        int n = sc.nextInt();\n        int[] nums = new int[n];\n        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();';
export const C_ARR = '    int n;\n    scanf("%d", &n);\n    int* nums = (int*)malloc(n * sizeof(int));\n    for (int i = 0; i < n; i++) scanf("%d", &nums[i]);';
