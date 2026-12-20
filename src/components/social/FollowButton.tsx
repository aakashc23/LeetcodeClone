import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { UserPlus, UserCheck, UserMinus, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { API_URL } from '../../config/api';
import { showError, showInfo } from '../../utils/toast';

export const FOLLOW_CHANGED_EVENT = 'ct:follow-changed';

interface Props {
  username: string;
  /** Skip the summary request when the parent already knows the state (lists). */
  initialFollowing?: boolean;
  size?: 'sm' | 'md';
  onChange?: (following: boolean) => void;
  className?: string;
}

const FollowButton: React.FC<Props> = ({ username, initialFollowing, size = 'md', onChange, className = '' }) => {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [following, setFollowing] = useState<boolean | null>(initialFollowing ?? null);
  const [busy, setBusy] = useState(false);
  const [hover, setHover] = useState(false);
  const isSelf = !!user && user.username === username;

  useEffect(() => {
    if (initialFollowing !== undefined) { setFollowing(initialFollowing); return; }
    if (!token || isSelf || !username) return;
    let cancelled = false;
    axios.get(`${API_URL}/social/${encodeURIComponent(username)}/summary`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => { if (!cancelled) setFollowing(!!r.data.isFollowing); })
      .catch(() => { if (!cancelled) setFollowing(false); });
    return () => { cancelled = true; };
  }, [username, token, isSelf, initialFollowing]);

  if (isSelf) return null;

  const pad = size === 'sm' ? 'px-3 py-1 text-xs' : 'px-4 py-2 text-sm';

  const toggle = async () => {
    if (!token) {
      showInfo('Sign in to follow people');
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    if (busy || following === null) return;
    const next = !following;
    setBusy(true);
    setFollowing(next); // optimistic
    try {
      await axios({
        method: next ? 'post' : 'delete',
        url: `${API_URL}/social/follow/${encodeURIComponent(username)}`,
        headers: { Authorization: `Bearer ${token}` },
      });
      onChange?.(next);
      window.dispatchEvent(new CustomEvent(FOLLOW_CHANGED_EVENT, { detail: { username, following: next } }));
    } catch (e: any) {
      setFollowing(!next);
      showError(e?.response?.data?.message || 'Could not update follow');
    } finally {
      setBusy(false);
    }
  };

  const base = `inline-flex items-center justify-center gap-1.5 rounded-xl font-bold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-ink-950 disabled:opacity-70 ${pad} ${className}`;

  if (following) {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        aria-pressed="true"
        aria-label={`Unfollow ${username}`}
        className={`${base} min-w-[7rem] border ${hover ? 'border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400' : 'border-gold-500/50 bg-gold-400/10 text-gold-800 dark:text-gold-300'}`}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : hover ? <UserMinus className="h-4 w-4" aria-hidden="true" /> : <UserCheck className="h-4 w-4" aria-hidden="true" />}
        {hover ? 'Unfollow' : 'Following'}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy || (!!token && following === null)}
      aria-pressed="false"
      aria-label={`Follow ${username}`}
      className={`${base} btn-gold min-w-[7rem]`}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <UserPlus className="h-4 w-4" aria-hidden="true" />}
      Follow
    </button>
  );
};

export default FollowButton;
