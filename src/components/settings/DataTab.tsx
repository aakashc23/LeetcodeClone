import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { AlertTriangle, Download, Loader2, Trash2, X } from 'lucide-react';
import { API_URL } from '../../config/api';
import { showError, showSuccess } from '../../utils/toast';
import { useAuth } from '../../contexts/AuthContext';
import { Field, INPUT, Section, TabProps, errMsg } from './shared';
import { useNavigate } from 'react-router-dom';

const DataTab: React.FC<TabProps> = ({ data, token }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const auth = { headers: { Authorization: `Bearer ${token}` } };
  const [exporting, setExporting] = useState(false);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [pw, setPw] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [err, setErr] = useState('');
  const firstRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    firstRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !deleting) close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, deleting]);

  const close = () => { setOpen(false); setTyped(''); setPw(''); setErr(''); triggerRef.current?.focus(); };

  const download = async () => {
    setExporting(true);
    try {
      const res = await axios.get(`${API_URL}/account/export`, { ...auth, responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `codethrone-${data.username}-export.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showSuccess('Your data export has been downloaded');
    } catch (e) {
      showError(errMsg(e, 'Could not export your data'));
    } finally {
      setExporting(false);
    }
  };

  const canDelete = typed === data.username && (!data.hasPassword || pw.length > 0);
  const remove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canDelete) return;
    setDeleting(true);
    setErr('');
    try {
      await axios.delete(`${API_URL}/account`, {
        ...auth,
        data: data.hasPassword ? { password: pw } : { confirmUsername: typed },
      });
      showSuccess('Your account has been deleted');
      logout();
      navigate('/', { replace: true });
    } catch (e2) {
      const m = errMsg(e2, 'Could not delete your account');
      setErr(m);
      showError(m);
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Section title="Download your data" description="Get a copy of everything we store about you as a JSON file: profile, submissions, discussions, comments, notes, lists, follows and notifications. Your password is never included.">
        <button
          type="button"
          onClick={download}
          disabled={exporting}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-800 hover:border-gold-500 hover:text-gold-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 disabled:opacity-60 dark:border-white/15 dark:text-gray-200 dark:hover:text-gold-300"
        >
          {exporting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
          {exporting ? 'Preparing…' : 'Download my data'}
        </button>
      </Section>

      <Section tone="danger" title="Delete account" description="Permanently delete your account and everything attached to it: submissions, discussions, comments, notes, lists and notifications. This cannot be undone.">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-ink-900"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete my account
        </button>
      </Section>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => !deleting && close()}>
          <form
            onSubmit={remove}
            role="dialog"
            aria-modal="true"
            aria-labelledby="del-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-red-300 bg-white p-6 shadow-2xl dark:border-red-500/30 dark:bg-ink-800"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id="del-title" className="flex items-center gap-2 text-lg font-bold text-red-700 dark:text-red-300">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" /> Delete account?
              </h2>
              <button type="button" onClick={close} disabled={deleting} aria-label="Close dialog" className="rounded-md p-1 text-gray-500 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">This permanently removes your data. Consider downloading a copy first.</p>
            <div className="mt-5 space-y-4">
              <Field id="del-user" label={`Type your username (${data.username}) to confirm`}>
                <input ref={firstRef} id="del-user" className={INPUT} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
              </Field>
              {data.hasPassword && (
                <Field id="del-pw" label="Password">
                  <input id="del-pw" type="password" className={INPUT} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
                </Field>
              )}
              {err && <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">{err}</p>}
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={close} disabled={deleting} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:border-white/15 dark:text-gray-200 dark:hover:bg-white/5">Cancel</button>
              <button type="submit" disabled={!canDelete || deleting} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:cursor-not-allowed disabled:opacity-40">
                {deleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Delete forever
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default DataTab;
