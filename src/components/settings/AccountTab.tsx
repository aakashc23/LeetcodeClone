import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { API_URL } from '../../config/api';
import { showError, showSuccess } from '../../utils/toast';
import { useAuth } from '../../contexts/AuthContext';
import { Field, INPUT, SaveButton, Section, TabProps, errMsg } from './shared';

export const passwordStrength = (pw: string): { score: number; label: string } => {
  if (!pw) return { score: 0, label: '' };
  let s = 0;
  if (pw.length >= 6) s++;
  if (pw.length >= 10) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  else if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) s += 0.5;
  s = Math.min(4, Math.floor(s));
  return { score: s, label: ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'][s] };
};

const PasswordInput: React.FC<{ id: string; value: string; onChange: (v: string) => void; autoComplete: string; describedBy?: string }> = ({
  id, value, onChange, autoComplete, describedBy,
}) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={show ? 'text' : 'password'} className={`${INPUT} pr-10`} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} aria-describedby={describedBy} maxLength={128} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Hide password' : 'Show password'}
        aria-pressed={show}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-gray-500 hover:text-gold-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 rounded-r-lg dark:text-gray-400"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
};

const AccountTab: React.FC<TabProps> = ({ data, token, reload, setDirty }) => {
  const { refreshUser } = useAuth();
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  const [username, setUsername] = useState(data.username);
  const [unameSaving, setUnameSaving] = useState(false);
  const [unameErr, setUnameErr] = useState('');

  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwErr, setPwErr] = useState('');

  useEffect(() => setUsername(data.username), [data.username]);
  const dirty = username !== data.username || !!cur || !!next || !!confirm;
  useEffect(() => { setDirty(dirty); return () => setDirty(false); }, [dirty, setDirty]);

  const cooldownEnd = data.nextUsernameChangeAt ? new Date(data.nextUsernameChangeAt) : null;
  const locked = !!cooldownEnd && cooldownEnd.getTime() > Date.now();
  const nameValid = /^[a-zA-Z0-9_]{3,20}$/.test(username.trim());

  const saveUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnameErr('');
    if (!nameValid) return setUnameErr('3-20 characters: letters, numbers and underscores only');
    setUnameSaving(true);
    try {
      await axios.put(`${API_URL}/account/username`, { username: username.trim() }, auth);
      await reload();
      await refreshUser();
      showSuccess('Username updated');
    } catch (err) {
      const m = errMsg(err, 'Could not change username');
      setUnameErr(m);
      showError(m);
    } finally {
      setUnameSaving(false);
    }
  };

  const strength = passwordStrength(next);
  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwErr('');
    if (next.length < 6) return setPwErr('New password must be at least 6 characters');
    if (next !== confirm) return setPwErr('Passwords do not match');
    if (data.hasPassword && !cur) return setPwErr('Enter your current password');
    setPwSaving(true);
    try {
      await axios.put(`${API_URL}/account/password`, { currentPassword: cur || undefined, newPassword: next }, auth);
      setCur(''); setNext(''); setConfirm('');
      await reload();
      showSuccess(data.hasPassword ? 'Password updated' : 'Password set');
    } catch (err) {
      const m = errMsg(err, 'Could not update password');
      setPwErr(m);
      showError(m);
    } finally {
      setPwSaving(false);
    }
  };

  const barColors = ['bg-gray-300 dark:bg-white/15', 'bg-red-500', 'bg-orange-500', 'bg-gold-400', 'bg-emerald-500'];

  return (
    <div className="space-y-6">
      <Section title="Email" description="Your sign-in email. It is private and never shown to other users.">
        <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-gray-300">
          <Mail className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
          <span className="min-w-0 truncate">{data.email}</span>
          {data.isGoogle && <span className="ml-auto shrink-0 rounded-full bg-gold-400/15 px-2 py-0.5 text-[11px] font-bold text-gold-800 dark:text-gold-300">Google</span>}
        </div>
      </Section>

      <Section title="Username" description="Your username appears in your profile link. You can change it once every 30 days.">
        <form onSubmit={saveUsername} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <Field id="username" label="Username" error={unameErr} hint={locked ? `You can change it again on ${cooldownEnd!.toLocaleDateString()}.` : '3-20 characters: letters, numbers, underscores.'} className="w-full sm:max-w-sm">
            <input id="username" className={INPUT} value={username} onChange={(e) => setUsername(e.target.value)} maxLength={20} disabled={locked} autoComplete="username" aria-invalid={unameErr ? true : undefined} aria-describedby={unameErr ? 'username-err' : 'username-hint'} />
          </Field>
          <div className="sm:mt-7">
            <SaveButton loading={unameSaving} disabled={locked || username === data.username || !nameValid} label="Change username" />
          </div>
        </form>
      </Section>

      <Section title={data.hasPassword ? 'Change password' : 'Set a password'} description={data.hasPassword ? 'Use a strong password you do not use anywhere else.' : 'Your account uses Google sign-in. Set a password to also sign in with your email.'}>
        <form onSubmit={savePassword} noValidate className="max-w-md space-y-4">
          {data.hasPassword && (
            <Field id="cur-pw" label="Current password"><PasswordInput id="cur-pw" value={cur} onChange={setCur} autoComplete="current-password" /></Field>
          )}
          <Field id="new-pw" label="New password" hint="At least 6 characters. Mix upper and lower case, numbers and symbols for a stronger password.">
            <PasswordInput id="new-pw" value={next} onChange={setNext} autoComplete="new-password" describedBy="pw-strength" />
            {next && (
              <div id="pw-strength" className="mt-2" aria-live="polite">
                <div className="flex gap-1" aria-hidden="true">
                  {[1, 2, 3, 4].map((i) => (
                    <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= strength.score ? barColors[strength.score] : 'bg-gray-200 dark:bg-white/10'}`} />
                  ))}
                </div>
                <p className="mt-1 text-xs font-medium text-gray-600 dark:text-gray-300">Strength: {strength.label}</p>
              </div>
            )}
          </Field>
          <Field id="confirm-pw" label="Confirm new password" error={confirm && next !== confirm ? 'Passwords do not match' : ''}>
            <PasswordInput id="confirm-pw" value={confirm} onChange={setConfirm} autoComplete="new-password" />
          </Field>
          {pwErr && <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">{pwErr}</p>}
          <SaveButton loading={pwSaving} disabled={!next || !confirm || (data.hasPassword && !cur)} label={data.hasPassword ? 'Update password' : 'Set password'} />
          <p className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400"><Lock className="h-3.5 w-3.5" aria-hidden="true" /> Other devices stay signed in until their session expires.</p>
        </form>
      </Section>
    </div>
  );
};

export default AccountTab;
