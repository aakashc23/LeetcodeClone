import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Database, Settings2, ShieldCheck, SlidersHorizontal, User as UserIcon } from 'lucide-react';
import { API_URL } from '../config/api';
import { useAuth } from '../contexts/AuthContext';
import { showError } from '../utils/toast';
import { AccountData, TabSkeleton, errMsg } from '../components/settings/shared';
import ProfileTab from '../components/settings/ProfileTab';
import AccountTab from '../components/settings/AccountTab';
import PreferencesTab from '../components/settings/PreferencesTab';
import DataTab from '../components/settings/DataTab';

const TABS = [
  { id: 'profile', label: 'Profile', Icon: UserIcon },
  { id: 'account', label: 'Account', Icon: ShieldCheck },
  { id: 'preferences', label: 'Preferences', Icon: SlidersHorizontal },
  { id: 'data', label: 'Data & privacy', Icon: Database },
] as const;
type TabId = (typeof TABS)[number]['id'];

export default function Settings() {
  const { token } = useAuth();
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab') as TabId | null;
  const tab: TabId = TABS.some((t) => t.id === requested) ? (requested as TabId) : 'profile';

  const [data, setData] = useState<AccountData | null>(null);
  const [failed, setFailed] = useState(false);
  const dirtyRef = useRef(false);
  const [pending, setPending] = useState<TabId | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await axios.get<AccountData>(`${API_URL}/account`, { headers: { Authorization: `Bearer ${token}` } });
      setData(res.data);
      setFailed(false);
    } catch (e) {
      setFailed(true);
      showError(errMsg(e, 'Could not load your settings'));
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const setDirty = useCallback((d: boolean) => { dirtyRef.current = d; }, []);

  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => { if (dirtyRef.current) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);

  const go = (id: TabId) => {
    if (id === tab) return;
    if (dirtyRef.current) return setPending(id);
    setParams({ tab: id }, { replace: true });
  };
  const discardAndGo = () => {
    if (!pending) return;
    dirtyRef.current = false;
    setParams({ tab: pending }, { replace: true });
    setPending(null);
  };

  const onKeyNav = (e: React.KeyboardEvent) => {
    const i = TABS.findIndex((t) => t.id === tab);
    let n = -1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (i + 1) % TABS.length;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (i - 1 + TABS.length) % TABS.length;
    if (n >= 0) { e.preventDefault(); go(TABS[n].id); document.getElementById(`tab-${TABS[n].id}`)?.focus(); }
  };

  const tabProps = data && token ? { data, token, reload: load, setDirty } : null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gold-50/60 via-transparent to-transparent dark:from-gold-400/[0.06]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-400/15 text-gold-600 dark:text-gold-300"><Settings2 className="h-6 w-6" aria-hidden="true" /></span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">Settings</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">Manage your profile, account, preferences and data.</p>
          </div>
        </header>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <nav aria-label="Settings sections">
            <div role="tablist" aria-orientation="vertical" onKeyDown={onKeyNav} className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 lg:flex-col lg:overflow-visible">
              {TABS.map(({ id, label, Icon }) => {
                const active = id === tab;
                return (
                  <button
                    key={id}
                    id={`tab-${id}`}
                    role="tab"
                    aria-selected={active}
                    aria-controls="settings-panel"
                    tabIndex={active ? 0 : -1}
                    onClick={() => go(id)}
                    className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 lg:w-full ${
                      active
                        ? 'bg-gold-400 text-ink-950 shadow-gold-sm'
                        : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" /> {label}
                  </button>
                );
              })}
            </div>
          </nav>

          <main id="settings-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="min-w-0">
            {failed && !data ? (
              <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-white/10 dark:bg-ink-800/80">
                <p className="font-semibold text-gray-900 dark:text-white">We could not load your settings.</p>
                <button onClick={load} className="btn-gold mt-4 rounded-lg px-4 py-2 text-sm">Try again</button>
              </div>
            ) : !tabProps ? (
              <TabSkeleton />
            ) : tab === 'profile' ? (
              <ProfileTab {...tabProps} />
            ) : tab === 'account' ? (
              <AccountTab {...tabProps} />
            ) : tab === 'preferences' ? (
              <PreferencesTab {...tabProps} />
            ) : (
              <DataTab {...tabProps} />
            )}
          </main>
        </div>
      </div>

      {pending && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setPending(null)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="unsaved-title" onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gold-400/20 dark:bg-ink-800">
            <h2 id="unsaved-title" className="text-lg font-bold text-gray-900 dark:text-white">Discard unsaved changes?</h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">You have changes in this section that have not been saved.</p>
            <div className="mt-5 flex justify-end gap-3">
              <button autoFocus onClick={() => setPending(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 dark:border-white/15 dark:text-gray-200">Keep editing</button>
              <button onClick={discardAndGo} className="btn-gold rounded-lg px-4 py-2 text-sm">Discard</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
