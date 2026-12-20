const SITE = 'CodeThrone';

const TITLES: Array<[RegExp, string]> = [
  [/^\/$/, 'Practice, Compete, Get Hired'],
  [/^\/problems\/[^/]+/, 'Problem'],
  [/^\/problems/, 'Problems'],
  [/^\/top\/[^/]+/, 'Discussion'],
  [/^\/top/, 'Discuss'],
  [/^\/contest\/leaderboard/, 'Contest Leaderboard'],
  [/^\/contest\/[^/]+\/problem\//, 'Contest Problem'],
  [/^\/contest\/[^/]+\/problems/, 'Contest Problems'],
  [/^\/contest/, 'Contests'],
  [/^\/game\/leaderboard/, 'Battle Leaderboard'],
  [/^\/game\/(play|coding)/, 'Battle'],
  [/^\/game/, '1v1 Battles'],
  [/^\/rapidfire\/leaderboard/, 'Rapid Fire Leaderboard'],
  [/^\/rapidfire/, 'Rapid Fire'],
  [/^\/interview/, 'AI Interview'],
  [/^\/meet/, 'Live Meet'],
  [/^\/chats/, 'Chat'],
  [/^\/announcements\/[^/]+/, 'Announcement'],
  [/^\/announcements/, 'Announcements'],
  [/^\/profile\/([^/]+)/, ''],
  [/^\/redeem/, 'Redeem'],
  [/^\/company/, 'Company Problems'],
  [/^\/admin/, 'Admin'],
  [/^\/lists\/[^/]+/, 'List'],
  [/^\/lists/, 'My Lists'],
  [/^\/study-plans\/[^/]+/, 'Study Plan'],
  [/^\/study-plans/, 'Study Plans'],
  [/^\/review/, 'Review Queue'],
  [/^\/notifications/, 'Notifications'],
  [/^\/feed/, 'Following Feed'],
  [/^\/settings/, 'Settings'],
  [/^\/login/, 'Sign in'],
  [/^\/register/, 'Create account'],
  [/^\/oauth/, 'Signing you in'],
];

export const titleForPath = (pathname: string): string => {
  for (const [re, title] of TITLES) {
    const m = pathname.match(re);
    if (!m) continue;
    if (re.source.startsWith('^\\/profile')) {
      return `${decodeURIComponent(m[1])} · Profile · ${SITE}`;
    }
    return pathname === '/' ? `${SITE} · ${title}` : `${title} · ${SITE}`;
  }
  return `Page not found · ${SITE}`;
};

/** Pages where a footer would fight a full-screen layout. */
const NO_FOOTER: RegExp[] = [
  /^\/$/, // Home renders its own footer
  /^\/problems\/[^/]+/,
  /^\/contest\/[^/]+\/problem\//,
  /^\/game\/(play|coding)/,
  /^\/rapidfire\/play/,
  /^\/chats/,
  /^\/meet/,
  /^\/interview/,
  /^\/login/,
  /^\/register/,
  /^\/oauth/,
  /^\/admin/,
];
export const footerHidden = (pathname: string) => NO_FOOTER.some((re) => re.test(pathname));
