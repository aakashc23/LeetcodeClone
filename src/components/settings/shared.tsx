import React from 'react';
import { Loader2 } from 'lucide-react';

export const INPUT =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-gold-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500 dark:border-white/10 dark:bg-ink-900 dark:text-white dark:placeholder-gray-500 dark:disabled:bg-white/[0.03] dark:disabled:text-gray-500';

export const SURFACE_CARD =
  'rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-ink-800/80';

export interface AccountData {
  username: string;
  email: string;
  hasPassword: boolean;
  isGoogle: boolean;
  profile: {
    firstName?: string; lastName?: string; linkedIn?: string; github?: string; avatar?: string;
    bio?: string; location?: string; college?: string; branch?: string; graduationYear?: number | null;
  };
  preferences: { preferredLanguage: string; editorFontSize: number; darkMode: boolean; notifications: boolean };
  nextUsernameChangeAt: string | null;
  createdAt: string;
}

export interface TabProps {
  data: AccountData;
  token: string;
  reload: () => Promise<void>;
  setDirty: (dirty: boolean) => void;
}

export const errMsg = (e: unknown, fallback: string): string => {
  const m = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
  return m || fallback;
};

export const Section: React.FC<{ title: string; description?: string; children: React.ReactNode; tone?: 'default' | 'danger' }> = ({
  title, description, children, tone = 'default',
}) => (
  <section
    className={`${SURFACE_CARD} p-5 sm:p-6 ${tone === 'danger' ? '!border-red-300 dark:!border-red-500/30' : ''}`}
  >
    <h2 className={`text-lg font-bold ${tone === 'danger' ? 'text-red-700 dark:text-red-300' : 'text-gray-900 dark:text-white'}`}>{title}</h2>
    {description && <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{description}</p>}
    <div className="mt-5">{children}</div>
  </section>
);

export const Field: React.FC<{ id: string; label: string; hint?: string; error?: string; children: React.ReactNode; className?: string }> = ({
  id, label, hint, error, children, className = '',
}) => (
  <div className={className}>
    <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-gray-800 dark:text-gray-200">{label}</label>
    {children}
    {error ? (
      <p id={`${id}-err`} role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
    ) : hint ? (
      <p id={`${id}-hint`} className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">{hint}</p>
    ) : null}
  </div>
);

export const SaveButton: React.FC<{ loading?: boolean; disabled?: boolean; label?: string; onClick?: () => void; type?: 'button' | 'submit' }> = ({
  loading, disabled, label = 'Save changes', onClick, type = 'submit',
}) => (
  <button
    type={type}
    onClick={onClick}
    disabled={disabled || loading}
    className="btn-gold inline-flex min-w-[9rem] items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:transform-none dark:focus-visible:ring-offset-ink-900"
  >
    {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
    {loading ? 'Saving…' : label}
  </button>
);

export const Toggle: React.FC<{ id: string; checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }> = ({
  id, checked, onChange, label, description,
}) => (
  <div className="flex items-start justify-between gap-4">
    <div className="min-w-0">
      <label htmlFor={id} className="block cursor-pointer text-sm font-semibold text-gray-800 dark:text-gray-200">{label}</label>
      {description && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{description}</p>}
    </div>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-ink-900 ${
        checked ? 'border-gold-500 bg-gold-400' : 'border-gray-300 bg-gray-200 dark:border-white/15 dark:bg-white/10'
      }`}
    >
      <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  </div>
);

export const TabSkeleton: React.FC = () => (
  <div className="space-y-6" role="status" aria-label="Loading settings">
    {[0, 1].map((i) => (
      <div key={i} className={`${SURFACE_CARD} p-6`}>
        <div className="ct-skeleton h-5 w-40 rounded-md" />
        <div className="ct-skeleton mt-2 h-3 w-64 max-w-full rounded-md" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((k) => (
            <div key={k} className="space-y-2">
              <div className="ct-skeleton h-3.5 w-24 rounded-md" />
              <div className="ct-skeleton h-10 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);
