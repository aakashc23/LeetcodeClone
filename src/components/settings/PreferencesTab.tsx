import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Moon, Sun } from 'lucide-react';
import { API_URL } from '../../config/api';
import { showError, showSuccess } from '../../utils/toast';
import { useTheme } from '../../contexts/ThemeContext';
import { Field, INPUT, SaveButton, Section, TabProps, Toggle, errMsg } from './shared';

const LANGS: { id: string; label: string }[] = [
  { id: 'cpp', label: 'C++' }, { id: 'java', label: 'Java' }, { id: 'python', label: 'Python' }, { id: 'c', label: 'C' },
];

const PreferencesTab: React.FC<TabProps> = ({ data, token, reload, setDirty }) => {
  const { isDark, toggleTheme } = useTheme();
  const saved = data.preferences;
  const [lang, setLang] = useState(saved.preferredLanguage);
  const [size, setSize] = useState(saved.editorFontSize);
  const [notif, setNotif] = useState(saved.notifications);
  const [saving, setSaving] = useState(false);

  useEffect(() => { setLang(saved.preferredLanguage); setSize(saved.editorFontSize); setNotif(saved.notifications); }, [saved.preferredLanguage, saved.editorFontSize, saved.notifications]);

  const dirty = lang !== saved.preferredLanguage || size !== saved.editorFontSize || notif !== saved.notifications || isDark !== saved.darkMode;
  useEffect(() => { setDirty(dirty); return () => setDirty(false); }, [dirty, setDirty]);

  const setTheme = (dark: boolean) => { if (dark !== isDark) toggleTheme(); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.put(
        `${API_URL}/account/preferences`,
        { preferredLanguage: lang, editorFontSize: size, darkMode: isDark, notifications: notif },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await reload();
      showSuccess('Preferences saved');
    } catch (err) {
      showError(errMsg(err, 'Could not save preferences'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-6">
      <Section title="Appearance" description="The theme changes instantly. Save to remember it on your account.">
        <div role="radiogroup" aria-label="Theme" className="grid max-w-md grid-cols-2 gap-3">
          {[{ dark: true, label: 'Dark', Icon: Moon }, { dark: false, label: 'Light', Icon: Sun }].map(({ dark, label, Icon }) => (
            <button
              key={label}
              type="button"
              role="radio"
              aria-checked={isDark === dark}
              onClick={() => setTheme(dark)}
              className={`flex items-center gap-3 rounded-xl border-2 p-3 text-left text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${
                isDark === dark ? 'border-gold-400 bg-gold-400/10 text-gray-900 dark:text-white' : 'border-gray-200 text-gray-600 hover:border-gold-300 dark:border-white/10 dark:text-gray-300'
              }`}
            >
              <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${dark ? 'bg-ink-950 text-gold-300' : 'bg-gold-100 text-gold-700'}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
              {label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Code editor" description="Defaults used when you open a problem.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="lang" label="Default language">
            <select id="lang" className={INPUT} value={lang} onChange={(e) => setLang(e.target.value)}>
              {LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
            </select>
          </Field>
          <Field id="fontsize" label={`Font size: ${size}px`}>
            <input id="fontsize" type="range" min={10} max={24} step={1} value={size} onChange={(e) => setSize(+e.target.value)} className="w-full accent-gold-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400" aria-valuetext={`${size} pixels`} />
          </Field>
        </div>
        <pre aria-label="Editor font preview" className="mt-4 overflow-x-auto rounded-xl border border-gray-200 bg-gray-50 p-4 font-mono text-gray-800 dark:border-white/10 dark:bg-ink-950 dark:text-gray-200" style={{ fontSize: size, lineHeight: 1.6 }}>
{`int twoSum(vector<int>& nums, int target) {
    unordered_map<int,int> seen;
    for (int i = 0; i < nums.size(); i++) {
        if (seen.count(target - nums[i])) return {seen[target - nums[i]], i};
        seen[nums[i]] = i;
    }
}`}
        </pre>
      </Section>

      <Section title="Notifications">
        <Toggle id="notif" checked={notif} onChange={setNotif} label="In-app notifications" description="Replies, mentions, new followers and review reminders in your notification bell. System announcements are always delivered." />
      </Section>

      <div className="flex items-center gap-3">
        <SaveButton loading={saving} disabled={!dirty} />
        {dirty && <span className="text-xs text-amber-700 dark:text-gold-300">You have unsaved changes</span>}
      </div>
    </form>
  );
};

export default PreferencesTab;
