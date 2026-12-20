import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import axios from 'axios';
import {
  MessageSquare, Send, Pin, Lock, ArrowLeft, Trash2, Lightbulb, ArrowUpRight, Link2, Check,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { API_URL } from '../config/api';
import { showError, showSuccess } from '../utils/toast';
import {
  AuthorChip, DIFFICULTY_STYLES, Skeleton, SURFACE, fullDate, ratingTier, timeAgo,
} from '../components/discuss/shared';
import MarkdownView from '../components/discuss/MarkdownView';
import VoteBox from '../components/discuss/VoteBox';
import Composer from '../components/discuss/Composer';
import ReportButton from '../components/social/ReportButton';

interface Author {
  _id?: string;
  username: string;
  ratings?: { contestRating?: number };
}

interface CommentT {
  _id: string;
  content: string;
  author: Author | null;
  upvotes: string[];
  downvotes: string[];
  createdAt: string;
}

interface DiscussionT {
  _id: string;
  title: string;
  content: string;
  author: Author | null;
  tags: string[];
  upvotes: string[];
  downvotes: string[];
  comments: CommentT[];
  isPinned: boolean;
  isLocked: boolean;
  createdAt: string;
  problem?: { _id: string; title: string; difficulty?: string } | null;
}

const DiscussionDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [discussion, setDiscussion] = useState<DiscussionT | null>(null);
  const [newComment, setNewComment] = useState('');
  const [posting, setPosting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [commentSort, setCommentSort] = useState<'top' | 'new'>('top');
  const [commentVoteLoading, setCommentVoteLoading] = useState<string | null>(null);
  const [discussionVoteLoading, setDiscussionVoteLoading] = useState(false);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);

  const fetchDiscussion = async () => {
    try {
      const response = await axios.get(`${API_URL}/discussion/${id}`);
      setDiscussion(response.data);
    } catch {
      setDiscussion(null);
      showError('Error fetching discussion');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) { setLoading(true); fetchDiscussion(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Scroll to and briefly highlight a comment referenced by the URL hash
  useEffect(() => {
    if (!discussion || !location.hash.startsWith('#comment-')) return;
    const el = document.getElementById(location.hash.slice(1));
    if (!el) return;
    const t = setTimeout(() => {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('ring-2', 'ring-yellow-400', 'ring-offset-2');
      setTimeout(() => el.classList.remove('ring-2', 'ring-yellow-400', 'ring-offset-2'), 3000);
    }, 100);
    return () => clearTimeout(t);
  }, [discussion?._id, location.hash]);

  const authHeaders = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const voted = (votes: string[]) => !!user && votes.some((v) => String(v) === user.id);
  const without = (arr: string[]) => arr.filter((x) => String(x) !== user?.id);

  const handleVote = async (type: 'up' | 'down') => {
    if (!user || !discussion || !token) return;
    setDiscussionVoteLoading(true);
    try {
      const res = await axios.post(`${API_URL}/discussion/${discussion._id}/vote`, { type }, { headers: authHeaders });
      setDiscussion((d) => d && ({
        ...d,
        upvotes: res.data.userUpvoted ? [...without(d.upvotes), user.id] : without(d.upvotes),
        downvotes: res.data.userDownvoted ? [...without(d.downvotes), user.id] : without(d.downvotes),
      }));
    } catch {
      showError('Error voting');
    } finally {
      setDiscussionVoteLoading(false);
    }
  };

  const handleCommentVote = async (commentId: string, type: 'up' | 'down') => {
    if (!user || !discussion || !token) return;
    setCommentVoteLoading(commentId);
    try {
      const res = await axios.post(`${API_URL}/discussion/${discussion._id}/comments/${commentId}/vote`, { type }, { headers: authHeaders });
      setDiscussion((d) => d && ({
        ...d,
        comments: d.comments.map((c) => (c._id !== commentId ? c : {
          ...c,
          upvotes: res.data.userUpvoted ? [...without(c.upvotes), user.id] : without(c.upvotes),
          downvotes: res.data.userDownvoted ? [...without(c.downvotes), user.id] : without(c.downvotes),
        })),
      }));
    } catch {
      showError('Error voting on comment');
    } finally {
      setCommentVoteLoading(null);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !discussion || !newComment.trim() || !token || posting) return;
    setPosting(true);
    try {
      const response = await axios.post(`${API_URL}/discussion/${discussion._id}/comments`, { content: newComment }, { headers: authHeaders });
      setDiscussion({ ...discussion, comments: [...discussion.comments, response.data] });
      setNewComment('');
      showSuccess('Comment posted');
    } catch {
      showError('Error adding comment');
    } finally {
      setPosting(false);
    }
  };

  const handleDelete = async () => {
    if (!discussion || !token) return;
    if (!window.confirm('Delete this discussion permanently?')) return;
    try {
      await axios.delete(`${API_URL}/discussion/${discussion._id}`, { headers: authHeaders });
      showSuccess('Discussion deleted');
      navigate('/top');
    } catch {
      showError('Failed to delete discussion');
    }
  };

  const copyCommentLink = async (cid: string) => {
    const url = `${window.location.origin}${location.pathname}#comment-${cid}`;
    try { await navigator.clipboard.writeText(url); } catch { /* ignore */ }
    setCopiedLink(cid);
    setTimeout(() => setCopiedLink(null), 1500);
  };

  const sortedComments = useMemo(() => {
    const list = (discussion?.comments || []).filter((c) => c && c.author);
    const ts = (c: CommentT) => new Date(c.createdAt).getTime();
    const score = (c: CommentT) => c.upvotes.length - c.downvotes.length;
    return [...list].sort(commentSort === 'top' ? (a, b) => score(b) - score(a) || ts(a) - ts(b) : (a, b) => ts(b) - ts(a));
  }, [discussion?.comments, commentSort]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6" aria-busy="true" aria-label="Loading discussion">
        <Skeleton className="mb-6 h-9 w-48" />
        <div className={`${SURFACE} space-y-4 p-6`}>
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-10 w-56" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    );
  }

  if (!discussion) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <MessageSquare className="mb-4 h-12 w-12 text-gold-500/60" />
        <h2 className="mb-1 text-2xl font-bold text-gray-900 dark:text-white">Discussion not found</h2>
        <p className="mb-5 text-sm text-gray-600 dark:text-gray-400">It may have been removed or the link is incorrect.</p>
        <Link to="/top" className="btn-gold rounded-xl px-5 py-2.5 text-sm">Back to Discussions</Link>
      </div>
    );
  }

  const score = discussion.upvotes.length - discussion.downvotes.length;
  const authorTier = ratingTier(discussion.author?.ratings?.contestRating);
  const isAdmin = user?.role === 'admin';

  return (
    <div className="min-h-screen bg-gradient-to-b from-gold-50/60 via-transparent to-transparent dark:from-gold-400/[0.06]">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <nav className="mb-5 flex items-center justify-between gap-3" aria-label="Breadcrumb">
          <Link
            to="/top"
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 transition-colors hover:border-gold-500/50 hover:text-gold-800 dark:border-white/10 dark:bg-ink-800/80 dark:text-gray-200 dark:hover:text-gold-300"
          >
            <ArrowLeft className="h-4 w-4" /> Discussions
          </Link>
          {isAdmin && (
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-2 rounded-xl border border-red-500/40 px-3.5 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-500/10 dark:text-red-400"
            >
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          )}
        </nav>

        {/* Post */}
        <article className={`${SURFACE} mb-6 p-5 sm:p-7`}>
          <div className="flex gap-4 sm:gap-6">
            <div className="hidden shrink-0 sm:block">
              <VoteBox
                score={score}
                upvoted={voted(discussion.upvotes)}
                downvoted={voted(discussion.downvotes)}
                disabled={!user}
                loading={discussionVoteLoading}
                onVote={handleVote}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                {discussion.isPinned && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-gold-500/40 bg-gold-400/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-gold-800 dark:text-gold-300">
                    <Pin className="h-3 w-3" /> Pinned
                  </span>
                )}
                {discussion.isLocked && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-red-600 dark:text-red-400">
                    <Lock className="h-3 w-3" /> Locked
                  </span>
                )}
                {discussion.problem && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                    <Lightbulb className="h-3 w-3" /> Approaches
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-3xl dark:text-white">
                {discussion.title}
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-gray-500 dark:text-gray-400">
                {discussion.author && <AuthorChip username={discussion.author.username} rating={discussion.author.ratings?.contestRating} size="sm" />}
                {discussion.author?.ratings?.contestRating != null && (
                  <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${authorTier.chip}`}>
                    {authorTier.name} · {discussion.author.ratings.contestRating}
                  </span>
                )}
                <span aria-hidden="true">·</span>
                <time dateTime={discussion.createdAt} title={fullDate(discussion.createdAt)}>{timeAgo(discussion.createdAt)}</time>
                <span className="ml-auto">
                  <ReportButton targetType="discussion" discussionId={discussion._id} authorUsername={discussion.author?.username} />
                </span>
              </div>
              {discussion.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {discussion.tags.map((t) => (
                    <span key={t} className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-xs font-medium text-gray-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-300">
                      {t}
                    </span>
                  ))}
                </div>
              )}

              {discussion.problem && (
                <Link
                  to={`/problems/${discussion.problem._id}`}
                  className="group mt-5 flex items-center justify-between gap-3 rounded-xl border border-gold-500/30 bg-gold-400/[0.08] p-4 transition-all hover:border-gold-500/60 hover:bg-gold-400/15"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-gold-700 dark:text-gold-400">Related problem</p>
                    <p className="mt-0.5 truncate font-bold text-gray-900 dark:text-white">{discussion.problem.title}</p>
                    {discussion.problem.difficulty && (
                      <span className={`mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${DIFFICULTY_STYLES[discussion.problem.difficulty] || ''}`}>
                        {discussion.problem.difficulty}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-gold-700 group-hover:underline dark:text-gold-300">
                    Solve <ArrowUpRight className="h-4 w-4" />
                  </span>
                </Link>
              )}

              <MarkdownView content={discussion.content} className="mt-6" />

              <div className="mt-6 flex items-center justify-between border-t border-gray-200 pt-4 dark:border-white/10 sm:hidden">
                <VoteBox
                  horizontal
                  score={score}
                  upvoted={voted(discussion.upvotes)}
                  downvoted={voted(discussion.downvotes)}
                  disabled={!user}
                  loading={discussionVoteLoading}
                  onVote={handleVote}
                />
                <span className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
                  <MessageSquare className="h-4 w-4" /> {discussion.comments.length}
                </span>
              </div>
            </div>
          </div>
        </article>

        {/* Composer */}
        <section aria-label="Add a comment" className="mb-8">
          {user && !discussion.isLocked ? (
            <form onSubmit={handleAddComment} className={`${SURFACE} p-5`}>
              <h2 className="mb-3 text-base font-bold text-gray-900 dark:text-white">Join the discussion</h2>
              <Composer
                id="comment-body"
                label="Comment"
                value={newComment}
                onChange={setNewComment}
                placeholder="Share your thoughts, approach or a code snippet…"
                rows={5}
                maxLength={10000}
              />
              <div className="mt-3 flex justify-end">
                <button
                  type="submit"
                  disabled={!newComment.trim() || posting}
                  className="btn-gold inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-4 w-4" /> {posting ? 'Posting…' : 'Post Comment'}
                </button>
              </div>
            </form>
          ) : (
            <div className={`${SURFACE} flex items-center justify-center gap-2 p-5 text-sm text-gray-600 dark:text-gray-400`}>
              {discussion.isLocked ? (
                <><Lock className="h-4 w-4 text-red-500" /> This discussion is locked.</>
              ) : (
                <><Link to="/login" className="font-semibold text-gold-700 hover:underline dark:text-gold-300">Log in</Link> to join the discussion.</>
              )}
            </div>
          )}
        </section>

        {/* Comments */}
        <section aria-label="Comments">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Comments <span className="ml-1 rounded-full bg-gold-400/20 px-2 py-0.5 text-sm text-gold-800 dark:text-gold-300">{discussion.comments.length}</span>
            </h2>
            {discussion.comments.length > 1 && (
              <div role="tablist" aria-label="Sort comments" className="flex rounded-xl border border-gray-200 p-0.5 dark:border-white/10">
                {([['top', 'Top'], ['new', 'Newest']] as const).map(([k, label]) => (
                  <button
                    key={k}
                    role="tab"
                    type="button"
                    aria-selected={commentSort === k}
                    onClick={() => setCommentSort(k)}
                    className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                      commentSort === k ? 'bg-gold-400 text-ink-950' : 'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            {sortedComments.map((comment) => {
              const cScore = comment.upvotes.length - comment.downvotes.length;
              const tier = ratingTier(comment.author?.ratings?.contestRating);
              const isOp = comment.author?.username === discussion.author?.username;
              return (
                <article
                  key={comment._id}
                  id={`comment-${comment._id}`}
                  className={`${SURFACE} scroll-mt-24 p-4 transition-shadow duration-500 sm:p-5`}
                >
                  <div className="flex gap-3 sm:gap-4">
                    <div className="shrink-0">
                      <VoteBox
                        size="sm"
                        score={cScore}
                        upvoted={voted(comment.upvotes)}
                        downvoted={voted(comment.downvotes)}
                        disabled={!user}
                        loading={commentVoteLoading === comment._id}
                        onVote={(t) => handleCommentVote(comment._id, t)}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                        {comment.author && <AuthorChip username={comment.author.username} rating={comment.author.ratings?.contestRating} />}
                        {comment.author?.ratings?.contestRating != null && (
                          <span className={`rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${tier.chip}`}>{tier.name}</span>
                        )}
                        {isOp && (
                          <span className="rounded-full bg-gold-400 px-1.5 py-0.5 text-[10px] font-bold uppercase text-ink-950">Author</span>
                        )}
                        <time dateTime={comment.createdAt} title={fullDate(comment.createdAt)}>{timeAgo(comment.createdAt)}</time>
                        <span className="ml-auto inline-flex items-center gap-0.5">
                          <ReportButton targetType="comment" discussionId={discussion._id} commentId={comment._id} authorUsername={comment.author?.username} compact />
                        <button
                          type="button"
                          onClick={() => copyCommentLink(comment._id)}
                          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 hover:bg-gold-400/15 hover:text-gold-700 dark:hover:text-gold-300"
                          aria-label="Copy link to comment"
                        >
                          {copiedLink === comment._id ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Link2 className="h-3.5 w-3.5" />}
                        </button>
                        </span>
                      </div>
                      <MarkdownView content={comment.content} />
                    </div>
                  </div>
                </article>
              );
            })}
            {discussion.comments.length === 0 && (
              <div className={`${SURFACE} px-6 py-12 text-center`}>
                <MessageSquare className="mx-auto mb-3 h-10 w-10 text-gold-500/60" />
                <p className="font-semibold text-gray-900 dark:text-white">No comments yet</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Be the first to share your thoughts.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default DiscussionDetail;
