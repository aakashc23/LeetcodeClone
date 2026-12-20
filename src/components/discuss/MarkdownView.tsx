import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { Check, Copy } from 'lucide-react';

/** Extract plain text from a hast/React node tree (for the copy button). */
function nodeText(node: React.ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join('');
  if (React.isValidElement(node)) return nodeText((node.props as { children?: React.ReactNode }).children);
  return '';
}

const CodeBlock: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const [copied, setCopied] = useState(false);
  const child = React.Children.toArray(children)[0] as React.ReactElement<{ className?: string }> | undefined;
  const lang = /language-([\w+#-]+)/.exec(child?.props?.className || '')?.[1] || '';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(nodeText(children).replace(/\n$/, ''));
    } catch {
      const ta = document.createElement('textarea');
      ta.value = nodeText(children);
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch { /* ignore */ }
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="cm-code group relative my-4 overflow-hidden rounded-xl border border-gray-200 dark:border-white/10">
      <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-3 py-1.5 dark:border-white/10 dark:bg-white/[0.03]">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          {lang || 'code'}
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? 'Copied' : 'Copy code'}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-gray-500 transition-colors hover:bg-gold-400/15 hover:text-gold-700 dark:text-gray-400 dark:hover:text-gold-300"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="m-0 overflow-x-auto bg-[#fafaf9] p-4 text-[13px] leading-relaxed dark:bg-[#0b0b0b]">{children}</pre>
    </div>
  );
};

const STYLE = `
.cm-md { overflow-wrap: anywhere; font-size: 15px; line-height: 1.7; }
.cm-md > *:first-child { margin-top: 0; }
.cm-md > *:last-child { margin-bottom: 0; }
.cm-md p { margin: 0.75em 0; }
.cm-md h1, .cm-md h2, .cm-md h3, .cm-md h4 { font-weight: 700; line-height: 1.3; margin: 1.4em 0 0.5em; }
.cm-md h1 { font-size: 1.5em; } .cm-md h2 { font-size: 1.3em; } .cm-md h3 { font-size: 1.12em; } .cm-md h4 { font-size: 1em; }
.cm-md ul { list-style: disc; padding-left: 1.4em; margin: 0.75em 0; }
.cm-md ol { list-style: decimal; padding-left: 1.4em; margin: 0.75em 0; }
.cm-md li { margin: 0.25em 0; }
.cm-md li > p { margin: 0.25em 0; }
.cm-md a { color: #A16207; text-decoration: underline; text-underline-offset: 3px; }
.dark .cm-md a { color: #FDE047; }
.cm-md blockquote { margin: 1em 0; padding: 0.15em 1em; border-left: 3px solid #F5C518; background: rgba(245,197,24,0.07); border-radius: 0 8px 8px 0; }
.cm-md hr { border: 0; border-top: 1px solid rgba(128,128,128,0.25); margin: 1.5em 0; }
.cm-md :not(pre) > code { padding: 0.15em 0.4em; border-radius: 6px; font-size: 0.88em; background: rgba(245,197,24,0.14); color: #854D0E; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.dark .cm-md :not(pre) > code { background: rgba(245,197,24,0.12); color: #FDE047; }
.cm-md pre code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; background: transparent; padding: 0; white-space: pre; }
.cm-md table { display: block; max-width: 100%; overflow-x: auto; border-collapse: collapse; margin: 1em 0; font-size: 0.92em; }
.cm-md th, .cm-md td { border: 1px solid rgba(128,128,128,0.25); padding: 0.45em 0.8em; text-align: left; }
.cm-md th { background: rgba(245,197,24,0.1); font-weight: 600; }
.cm-md img { max-width: 100%; border-radius: 8px; }
.cm-md input[type=checkbox] { margin-right: 0.4em; accent-color: #F5C518; }
/* syntax highlight (light) */
.cm-md .hljs { color: #24292e; }
.cm-md .hljs-comment, .cm-md .hljs-quote { color: #6a737d; font-style: italic; }
.cm-md .hljs-keyword, .cm-md .hljs-selector-tag, .cm-md .hljs-literal, .cm-md .hljs-doctag { color: #b3261e; }
.cm-md .hljs-string, .cm-md .hljs-regexp, .cm-md .hljs-addition { color: #0a6b3b; }
.cm-md .hljs-number, .cm-md .hljs-symbol, .cm-md .hljs-bullet { color: #a16207; }
.cm-md .hljs-title, .cm-md .hljs-section, .cm-md .hljs-title.function_, .cm-md .hljs-title.class_ { color: #6f42c1; }
.cm-md .hljs-built_in, .cm-md .hljs-type, .cm-md .hljs-attr, .cm-md .hljs-attribute { color: #005cc5; }
.cm-md .hljs-variable, .cm-md .hljs-template-variable, .cm-md .hljs-params { color: #24292e; }
.cm-md .hljs-meta { color: #735c0f; }
.cm-md .hljs-deletion { color: #b31d28; }
/* syntax highlight (dark, gold flavoured) */
.dark .cm-md .hljs { color: #e7e5e4; }
.dark .cm-md .hljs-comment, .dark .cm-md .hljs-quote { color: #78716c; }
.dark .cm-md .hljs-keyword, .dark .cm-md .hljs-selector-tag, .dark .cm-md .hljs-literal, .dark .cm-md .hljs-doctag { color: #FDE047; }
.dark .cm-md .hljs-string, .dark .cm-md .hljs-regexp, .dark .cm-md .hljs-addition { color: #86efac; }
.dark .cm-md .hljs-number, .dark .cm-md .hljs-symbol, .dark .cm-md .hljs-bullet { color: #fdba74; }
.dark .cm-md .hljs-title, .dark .cm-md .hljs-section, .dark .cm-md .hljs-title.function_, .dark .cm-md .hljs-title.class_ { color: #93c5fd; }
.dark .cm-md .hljs-built_in, .dark .cm-md .hljs-type, .dark .cm-md .hljs-attr, .dark .cm-md .hljs-attribute { color: #c4b5fd; }
.dark .cm-md .hljs-variable, .dark .cm-md .hljs-template-variable, .dark .cm-md .hljs-params { color: #e7e5e4; }
.dark .cm-md .hljs-meta { color: #fcd34d; }
.dark .cm-md .hljs-deletion { color: #fca5a5; }
`;

/**
 * Safe Markdown renderer: GFM, syntax-highlighted fenced code with copy button.
 * No raw HTML (rehype-raw is intentionally NOT enabled).
 */
const MarkdownView: React.FC<{ content: string; className?: string }> = ({ content, className = '' }) => (
  <div className={`cm-md text-gray-800 dark:text-gray-200 ${className}`}>
    <style>{STYLE}</style>
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[[rehypeHighlight, { detect: true, ignoreMissing: true }]]}
      components={{
        pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
        a: ({ href, children }) => (
          <a href={href} target="_blank" rel="noopener noreferrer nofollow">{children}</a>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  </div>
);

export default MarkdownView;
