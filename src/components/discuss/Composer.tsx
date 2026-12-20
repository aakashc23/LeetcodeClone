import React, { useRef, useState } from 'react';
import { Bold, Code, Code2, Italic, List, Link2 } from 'lucide-react';
import MarkdownView from './MarkdownView';

/** Markdown composer with Write / Preview tabs and a tiny formatting toolbar. */
const Composer: React.FC<{
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  required?: boolean;
  maxLength?: number;
}> = ({ id, label, value, onChange, placeholder, rows = 6, required, maxLength = 20000 }) => {
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const ref = useRef<HTMLTextAreaElement>(null);

  const wrap = (before: string, after = before, sample = 'text') => {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const sel = value.slice(s, e) || sample;
    const next = value.slice(0, s) + before + sel + after + value.slice(e);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + sel.length);
    });
  };

  const tools = [
    { icon: Bold, label: 'Bold', run: () => wrap('**') },
    { icon: Italic, label: 'Italic', run: () => wrap('*') },
    { icon: Code, label: 'Inline code', run: () => wrap('`', '`', 'code') },
    { icon: Code2, label: 'Code block', run: () => wrap('\n```python\n', '\n```\n', 'your code here') },
    { icon: List, label: 'List', run: () => wrap('\n- ', '', 'item') },
    { icon: Link2, label: 'Link', run: () => wrap('[', '](https://)', 'link text') },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-gray-300 bg-white focus-within:border-gold-500 focus-within:ring-2 focus-within:ring-gold-500/30 dark:border-white/15 dark:bg-ink-900">
      <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-2 dark:border-white/10 dark:bg-white/[0.03]">
        <div role="tablist" aria-label={`${label} mode`} className="flex">
          {(['write', 'preview'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`relative px-3 py-2 text-sm font-semibold capitalize transition-colors ${
                tab === t ? 'text-gold-700 dark:text-gold-300' : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              {t}
              {tab === t && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded bg-gold-500" />}
            </button>
          ))}
        </div>
        {tab === 'write' && (
          <div className="flex items-center gap-0.5">
            {tools.map(({ icon: Icon, label: l, run }) => (
              <button
                key={l}
                type="button"
                onClick={run}
                aria-label={l}
                title={l}
                className="rounded-md p-1.5 text-gray-500 transition-colors hover:bg-gold-400/15 hover:text-gold-700 dark:text-gray-400 dark:hover:text-gold-300"
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        )}
      </div>
      {tab === 'write' ? (
        <>
          <label htmlFor={id} className="sr-only">{label}</label>
          <textarea
            id={id}
            ref={ref}
            rows={rows}
            value={value}
            required={required}
            maxLength={maxLength}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="block w-full resize-y border-0 bg-transparent px-4 py-3 font-mono text-sm leading-relaxed text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-0 dark:text-gray-100"
          />
        </>
      ) : (
        <div className="min-h-[8rem] px-4 py-3" role="tabpanel" aria-label="Preview">
          {value.trim() ? (
            <MarkdownView content={value} />
          ) : (
            <p className="text-sm italic text-gray-500 dark:text-gray-400">Nothing to preview yet.</p>
          )}
        </div>
      )}
      <div className="flex items-center justify-between border-t border-gray-200 px-3 py-1.5 text-[11px] text-gray-500 dark:border-white/10 dark:text-gray-400">
        <span>Markdown supported · fenced code blocks get syntax highlighting</span>
        <span className="tabular-nums">{value.length.toLocaleString()}/{maxLength.toLocaleString()}</span>
      </div>
    </div>
  );
};

export default Composer;
