import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { titleForPath } from './routeMeta';

/** Scroll-to-top on navigation (not for hash links) + per-route document.title. */
export const RouteEffects: React.FC = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    document.title = titleForPath(pathname);
  }, [pathname]);

  useEffect(() => {
    if (hash) {
      // Let the target render, then bring it into view if it exists.
      const id = decodeURIComponent(hash.slice(1));
      const t = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 60);
      return () => window.clearTimeout(t);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
};

/**
 * Fades the page in when the top-level section changes. Keyed on the first
 * path segment so sibling routes that share a component (e.g. /game/coding ->
 * /game/play/:id) are never remounted. Opacity only: no transform, so fixed /
 * sticky descendants keep working.
 */
export const PageTransition: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const section = pathname.split('/')[1] || 'home';
  return (
    <div key={section} className="ct-page-enter">
      {children}
    </div>
  );
};
