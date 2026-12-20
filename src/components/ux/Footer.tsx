import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Code, Github, Linkedin, Mail } from 'lucide-react';
import { footerHidden } from './routeMeta';

const product = [
  { to: '/problems', label: 'Problems' },
  { to: '/contest', label: 'Contests' },
  { to: '/game', label: '1v1 Battles' },
  { to: '/rapidfire', label: 'Rapid Fire' },
  { to: '/interview', label: 'AI Interview' },
];
const community = [
  { to: '/top', label: 'Discuss' },
  { to: '/meet', label: 'Live Meet' },
  { to: '/chats', label: 'Chat' },
  { to: '/announcements', label: 'Announcements' },
  { to: '/redeem', label: 'Redeem' },
];
const company = [
  { to: '/company-problems', label: 'Company Problems' },
  { to: '/contest/leaderboard', label: 'Leaderboard' },
];

const col = 'text-sm text-gray-600 dark:text-gray-400 hover:text-yellow-700 dark:hover:text-yellow-300 transition-colors';

const Footer: React.FC = () => {
  const { pathname } = useLocation();
  if (footerHidden(pathname)) return null;
  const year = new Date().getFullYear();

  const Column: React.FC<{ title: string; links: { to: string; label: string }[] }> = ({ title, links }) => (
    <nav aria-label={title}>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-900 dark:text-gray-200 mb-4">{title}</h3>
      <ul className="space-y-2.5">
        {links.map((l) => (
          <li key={l.to}>
            <Link to={l.to} className={col}>
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );

  return (
    <footer className="relative z-10 mt-16 border-t border-gray-200 dark:border-yellow-400/15 bg-white/70 dark:bg-ink-950/80 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 md:gap-10">
          <div className="col-span-2">
            <Link to="/" className="inline-flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-gradient-to-br from-yellow-300 to-yellow-600 shadow-gold-sm">
                <Code className="h-5 w-5 text-black" aria-hidden="true" />
              </span>
              <span className="text-lg font-extrabold tracking-tight text-gold-gradient">CodeThrone</span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-gray-600 dark:text-gray-400 max-w-sm">
              Practice smarter, compete live and get interview-ready. AI hints, 1v1 battles and a community that
              actually helps.
            </p>
            <div className="mt-5 flex items-center gap-2">
              {[
                { href: 'https://github.com/', label: 'GitHub', icon: <Github className="h-4 w-4" /> },
                { href: 'https://www.linkedin.com/', label: 'LinkedIn', icon: <Linkedin className="h-4 w-4" /> },
                { href: 'https://x.com/', label: 'X (Twitter)', icon: <span className="text-[13px] font-bold leading-none">X</span> },
                { href: 'mailto:hello@codethrone.dev', label: 'Email', icon: <Mail className="h-4 w-4" /> },
              ].map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  aria-label={s.label}
                  target={s.href.startsWith('http') ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-400 hover:text-yellow-700 dark:hover:text-yellow-300 hover:border-yellow-500/50 hover:bg-yellow-400/10 transition-colors"
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>
          <Column title="Product" links={product} />
          <Column title="Community" links={community} />
          <Column title="Explore" links={company} />
        </div>

        <div className="mt-10 pt-6 border-t border-gray-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-gray-500 dark:text-gray-500">
            &copy; {year} CodeThrone. All rights reserved.
          </p>
          <div className="flex items-center gap-4 flex-wrap justify-center">
            <a href="#" className="text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">Privacy</a>
            <a href="#" className="text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">Terms</a>
            <span
              className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400"
              role="status"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60 ct-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              All systems normal
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
