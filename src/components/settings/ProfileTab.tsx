import React, { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { Camera, Loader2 } from 'lucide-react';
import { API_URL } from '../../config/api';
import { showError, showSuccess } from '../../utils/toast';
import { useAuth } from '../../contexts/AuthContext';
import { Avatar } from '../discuss/shared';
import { Field, INPUT, SaveButton, Section, TabProps, errMsg } from './shared';

const isUrl = (v: string) => {
  if (!v) return true;
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

const toForm = (p: TabProps['data']['profile']) => ({
  firstName: p.firstName || '', lastName: p.lastName || '', bio: p.bio || '', location: p.location || '',
  college: p.college || '', branch: p.branch || '', graduationYear: p.graduationYear ? String(p.graduationYear) : '',
  github: p.github || '', linkedIn: p.linkedIn || '',
});

const ProfileTab: React.FC<TabProps> = ({ data, token, reload, setDirty }) => {
  const { refreshUser } = useAuth();
  const initial = useMemo(() => toForm(data.profile), [data.profile]);
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => setForm(initial), [initial]);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  useEffect(() => { setDirty(dirty); return () => setDirty(false); }, [dirty, setDirty]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const year = form.graduationYear.trim();
  const errors = {
    github: isUrl(form.github.trim()) ? '' : 'Enter a full URL starting with https://',
    linkedIn: isUrl(form.linkedIn.trim()) ? '' : 'Enter a full URL starting with https://',
    graduationYear: !year || (/^\d{4}$/.test(year) && +year >= 1950 && +year <= 2100) ? '' : 'Enter a 4-digit year',
    bio: form.bio.length > 300 ? 'Bio can be at most 300 characters' : '',
  };
  const hasErrors = Object.values(errors).some(Boolean);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasErrors) return showError('Please fix the highlighted fields');
    setSaving(true);
    try {
      await axios.put(
        `${API_URL}/profile/update`,
        {
          profile: {
            ...data.profile,
            firstName: form.firstName.trim(), lastName: form.lastName.trim(), bio: form.bio.trim(),
            location: form.location.trim(), college: form.college.trim(), branch: form.branch.trim(),
            graduationYear: year ? parseInt(year, 10) : null, github: form.github.trim(), linkedIn: form.linkedIn.trim(),
          },
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await reload();
      await refreshUser();
      showSuccess('Profile saved');
    } catch (err) {
      showError(errMsg(err, 'Could not save profile'));
    } finally {
      setSaving(false);
    }
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return showError('Please choose an image file');
    if (file.size > 5 * 1024 * 1024) return showError('Image must be under 5 MB');
    setPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('profileImage', file);
      await axios.put(`${API_URL}/profile/upload-image`, fd, { headers: { Authorization: `Bearer ${token}` } });
      await reload();
      await refreshUser();
      showSuccess('Avatar updated');
    } catch (err) {
      showError(errMsg(err, 'Could not upload image'));
    } finally {
      setUploading(false);
      setPreview(null);
    }
  };

  const invalid = (k: keyof typeof errors) => (errors[k] ? true : undefined);
  const desc = (k: keyof typeof errors) => (errors[k] ? `${k}-err` : undefined);

  return (
    <form onSubmit={save} className="space-y-6" noValidate>
      <Section title="Avatar" description="Shown on your profile, in discussions and on leaderboards. PNG, JPG or GIF up to 5 MB.">
        <div className="flex items-center gap-5">
          <div className="relative">
            {preview ? (
              <img src={preview} alt="New avatar preview" className="h-20 w-20 rounded-full object-cover ring-2 ring-gold-400/60" />
            ) : (
              <Avatar name={data.username} src={data.profile.avatar} size="lg" ring={false} />
            )}
            {uploading && (
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50" role="status" aria-label="Uploading">
                <Loader2 className="h-6 w-6 animate-spin text-gold-300" />
              </span>
            )}
          </div>
          <div>
            <input ref={fileRef} type="file" accept="image/*" className="sr-only" id="avatar-file" onChange={onFile} aria-label="Upload avatar image" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3.5 py-2 text-sm font-semibold text-gray-800 hover:border-gold-500 hover:text-gold-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 disabled:opacity-50 dark:border-white/15 dark:text-gray-200 dark:hover:text-gold-300"
            >
              <Camera className="h-4 w-4" aria-hidden="true" /> Upload new photo
            </button>
          </div>
        </div>
      </Section>

      <Section title="Public profile" description="This information appears on your public profile page.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="firstName" label="First name"><input id="firstName" className={INPUT} value={form.firstName} onChange={set('firstName')} maxLength={50} autoComplete="given-name" /></Field>
          <Field id="lastName" label="Last name"><input id="lastName" className={INPUT} value={form.lastName} onChange={set('lastName')} maxLength={50} autoComplete="family-name" /></Field>
          <Field id="bio" label="Bio" className="sm:col-span-2" error={errors.bio} hint={`${form.bio.length}/300`}>
            <textarea id="bio" rows={3} className={`${INPUT} resize-y`} value={form.bio} onChange={set('bio')} aria-invalid={invalid('bio')} aria-describedby={desc('bio') || 'bio-hint'} placeholder="Tell the community what you are working on" />
          </Field>
          <Field id="location" label="Location"><input id="location" className={INPUT} value={form.location} onChange={set('location')} maxLength={80} /></Field>
          <Field id="college" label="College / company"><input id="college" className={INPUT} value={form.college} onChange={set('college')} maxLength={100} /></Field>
          <Field id="branch" label="Branch / role"><input id="branch" className={INPUT} value={form.branch} onChange={set('branch')} maxLength={80} /></Field>
          <Field id="graduationYear" label="Graduation year" error={errors.graduationYear}>
            <input id="graduationYear" inputMode="numeric" className={INPUT} value={form.graduationYear} onChange={set('graduationYear')} maxLength={4} placeholder="2027" aria-invalid={invalid('graduationYear')} aria-describedby={desc('graduationYear')} />
          </Field>
          <Field id="github" label="GitHub URL" error={errors.github}>
            <input id="github" type="url" className={INPUT} value={form.github} onChange={set('github')} placeholder="https://github.com/you" aria-invalid={invalid('github')} aria-describedby={desc('github')} />
          </Field>
          <Field id="linkedIn" label="LinkedIn URL" error={errors.linkedIn}>
            <input id="linkedIn" type="url" className={INPUT} value={form.linkedIn} onChange={set('linkedIn')} placeholder="https://linkedin.com/in/you" aria-invalid={invalid('linkedIn')} aria-describedby={desc('linkedIn')} />
          </Field>
        </div>
        <div className="mt-6 flex items-center gap-3">
          <SaveButton loading={saving} disabled={!dirty || hasErrors} />
          {dirty && <span className="text-xs text-amber-700 dark:text-gold-300">You have unsaved changes</span>}
        </div>
      </Section>
    </form>
  );
};

export default ProfileTab;
