import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
const MOD = isMac ? '\u2318' : 'Ctrl';

const groups: { title: string; rows: { keys: string[]; label: string }[] }[] = [
  {
    title: 'General',
    rows: [
      { keys: [MOD, 'K'], label: 'Open command palette' },
      { keys: ['?'], label: 'Show this help' },
      { keys: ['Esc'], label: 'Close dialogs' },
    ],
  },
  {
    title: 'Go to',
    rows: [
      { keys: ['G', 'P'], label: 'Problems' },
      { keys: ['G', 'D'], label: 'Discuss' },
      { keys: ['G', 'C'], label: 'Contests' },
    ],
  },
  {
    title: 'In the palette',
    rows: [
      { keys: ['\u2191', '\u2193'], label: 'Move selection' },
      { keys: ['\u21B5'], label: 'Open selected item' },
    ],
  },
];

const ShortcutsHelp: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  const prev = useRef<HTMLElement | null>(null);
  useEffect(() => {
    prev.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => prev.current?.focus?.();
  }, []);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center px-3"
      onKeyDown={(e) => {
        if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
        if (e.key === 'Tab') { e.preventDefault(); closeRef.current?.focus(); }
      }}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm ct-fade-in" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        className="relative w-full max-w-md rounded-2xl border border-gray-200 dark:border-yellow-400/20 bg-white dark:bg-ink-900 shadow-2xl p-6 ct-pop-in"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 id="shortcuts-title" className="text-lg font-bold text-gray-900 dark:text-white">Keyboard shortcuts</h2>
          <button ref={closeRef} onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-5">
          {groups.map((g) => (
            <section key={g.title}>
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-2">{g.title}</h3>
              <ul className="divide-y divide-gray-100 dark:divide-white/5">
                {g.rows.map((r) => (
                  <li key={r.label} className="flex items-center justify-between py-2 text-sm text-gray-700 dark:text-gray-300">
                    <span>{r.label}</span>
                    <span className="flex items-center gap-1">
                      {r.keys.map((k, i) => (
                        <React.Fragment key={k}>
                          {i > 0 && g.title === 'Go to' && <span className="text-xs text-gray-400">then</span>}
                          <kbd className="ct-kbd">{k}</kbd>
                        </React.Fragment>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ShortcutsHelp;
