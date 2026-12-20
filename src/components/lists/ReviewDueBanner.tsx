import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowRight, Brain } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { API_URL } from '../../config/api';
import { authHeader } from './shared';

/** Slim gold banner shown to signed-in users with problems due for spaced-repetition review. */
const ReviewDueBanner: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { user, token } = useAuth();
  const [due, setDue] = useState(0);
  useEffect(() => {
    if (!user || !token) { setDue(0); return; }
    let live = true;
    axios.get(`${API_URL}/review/count`, authHeader(token)).then((r) => { if (live) setDue(r.data?.due || 0); }).catch(() => {});
    return () => { live = false; };
  }, [user, token]);
  if (!user || due <= 0) return null;
  return (
    <Link to="/review" className={`flex items-center gap-3 rounded-xl border border-gold-500/40 bg-gradient-to-r from-gold-400/20 via-gold-400/10 to-transparent px-4 py-2.5 text-sm text-gray-900 dark:text-gold-100 hover:border-gold-500/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${className}`}>
      <Brain className="h-4 w-4 shrink-0 text-gold-600 dark:text-gold-300" aria-hidden="true" />
      <span className="flex-1"><strong>{due}</strong> problem{due === 1 ? '' : 's'} due for review</span>
      <span className="inline-flex items-center gap-1 font-semibold text-gold-700 dark:text-gold-300">Review now <ArrowRight className="h-4 w-4" /></span>
    </Link>
  );
};

export default ReviewDueBanner;
