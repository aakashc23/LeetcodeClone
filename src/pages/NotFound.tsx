import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Compass, Home, Search, ArrowLeft } from 'lucide-react';
import { OPEN_PALETTE_EVENT } from '../components/ux/GlobalUX';

const NotFound: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-xl w-full text-center">
        <div className="relative inline-block">
          <div className="absolute inset-0 -z-10 blur-3xl opacity-40 bg-yellow-400/30 rounded-full" aria-hidden="true" />
          <p className="text-[8rem] sm:text-[10rem] font-black leading-none tracking-tighter text-gold-gradient select-none">404</p>
        </div>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">This page took a wrong turn</h1>
        <p className="mt-3 text-gray-600 dark:text-gray-400">
          We couldn&apos;t find <code className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-white/10 text-sm break-all">{pathname}</code>. It may have moved,
          or the link might be mistyped.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/" className="btn-gold inline-flex items-center gap-2 px-6 py-3 rounded-xl">
            <Home className="h-4 w-4" aria-hidden="true" /> Back home
          </Link>
          <Link
            to="/problems"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold border border-gray-300 dark:border-yellow-400/30 text-gray-800 dark:text-yellow-200 hover:bg-yellow-400/10 transition-colors"
          >
            <Compass className="h-4 w-4" aria-hidden="true" /> Browse problems
          </Link>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT))}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
          >
            <Search className="h-4 w-4" aria-hidden="true" /> Search
          </button>
        </div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mt-6 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Go back
        </button>
      </div>
    </div>
  );
};

export default NotFound;
