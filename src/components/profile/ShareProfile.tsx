import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Code2, Copy, Link2, Share2, X } from 'lucide-react';
import { API_URL } from '../../config/api';
import { showError, showSuccess } from '../../utils/toast';

const absolute = (base: string) => new URL(base, window.location.origin).toString().replace(/\/$/, '');

const ShareProfile: React.FC<{ username: string }> = ({ username }) => {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [copied, setCopied] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const profileUrl = `${window.location.origin}/profile/${encodeURIComponent(username)}`;
  const cardUrl = useMemo(
    () => `${absolute(API_URL)}/card/${encodeURIComponent(username)}${theme === 'light' ? '?theme=light' : ''}`,
    [username, theme]
  );
  const markdown = `[![CodeThrone stats](${cardUrl})](${profileUrl})`;
  const html = `<a href="${profileUrl}"><img src="${cardUrl}" alt="CodeThrone stats for ${username}" width="495" height="195" /></a>`;
  const text = encodeURIComponent(`Check out my CodeThrone coding stats`);

  useEffect(() => { setLoaded(false); }, [cardUrl]);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); triggerRef.current?.focus(); };
  }, [open]);

  const copy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      if (!ok) return showError('Could not copy. Select the text and copy it manually.');
    }
    setCopied(key);
    showSuccess('Copied to clipboard');
    setTimeout(() => setCopied((c) => (c === key ? null : c)), 1800);
  };

  const Row = ({ id, label, value, icon }: { id: string; label: string; value: string; icon: React.ReactNode }) => (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <label htmlFor={`share-${id}`} className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-gray-600 dark:text-gray-400">{icon}{label}</label>
        <button
          type="button"
          onClick={() => copy(id, value)}
          aria-label={`Copy ${label}`}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-gold-700 hover:bg-gold-400/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:text-gold-300"
        >
          {copied === id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copied === id ? 'Copied' : 'Copy'}
        </button>
      </div>
      <input
        id={`share-${id}`}
        readOnly
        value={value}
        onFocus={(e) => e.currentTarget.select()}
        className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 font-mono text-xs text-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:border-white/10 dark:bg-ink-950 dark:text-gray-200"
      />
    </div>
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="inline-flex items-center gap-2 rounded-lg border border-gold-500/50 px-3.5 py-2 text-sm font-semibold text-gold-700 hover:bg-gold-400/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:text-gold-300"
      >
        <Share2 className="h-4 w-4" aria-hidden="true" /> Share
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 sm:items-center" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-title"
            onClick={(e) => e.stopPropagation()}
            className="my-auto w-full max-w-xl rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl dark:border-gold-400/20 dark:bg-ink-800 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="share-title" className="text-lg font-bold text-gray-900 dark:text-white">Share your profile</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">Embed a live stats card in your GitHub README, LinkedIn or portfolio.</p>
              </div>
              <button ref={closeRef} type="button" onClick={() => setOpen(false)} aria-label="Close share dialog" className="rounded-md p-1 text-gray-500 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:hover:text-white"><X className="h-5 w-5" /></button>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-gray-600 dark:text-gray-400">Card theme</span>
              <div role="radiogroup" aria-label="Card theme" className="inline-flex rounded-lg border border-gray-200 p-0.5 dark:border-white/10">
                {(['dark', 'light'] as const).map((t) => (
                  <button key={t} type="button" role="radio" aria-checked={theme === t} onClick={() => setTheme(t)} className={`rounded-md px-3 py-1 text-xs font-semibold capitalize focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${theme === t ? 'bg-gold-400 text-ink-950' : 'text-gray-600 dark:text-gray-300'}`}>{t}</button>
                ))}
              </div>
            </div>

            <div className={`mt-3 overflow-x-auto rounded-xl border p-3 ${theme === 'light' ? 'border-gray-200 bg-white' : 'border-white/10 bg-[#0d1117]'}`}>
              <div className="relative mx-auto" style={{ width: 495, maxWidth: '100%', aspectRatio: '495 / 195' }}>
                {!loaded && <div className="ct-skeleton absolute inset-0 rounded-xl" aria-hidden="true" />}
                <img src={cardUrl} alt={`CodeThrone stats card for ${username}`} width={495} height={195} onLoad={() => setLoaded(true)} className={`h-full w-full ${loaded ? '' : 'opacity-0'}`} />
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <Row id="link" label="Profile link" value={profileUrl} icon={<Link2 className="h-3.5 w-3.5" />} />
              <Row id="md" label="Markdown" value={markdown} icon={<Code2 className="h-3.5 w-3.5" />} />
              <Row id="html" label="HTML" value={html} icon={<Code2 className="h-3.5 w-3.5" />} />
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <a href={`https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(profileUrl)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-ink-950 px-4 py-2 text-sm font-semibold text-white hover:bg-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:border dark:border-white/15">Share on X</a>
              <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(profileUrl)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#0a66c2] px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">Share on LinkedIn</a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ShareProfile;
