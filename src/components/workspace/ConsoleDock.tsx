import React from 'react'
import { CheckCircle2, ListChecks, Loader2, RotateCcw, Terminal, XCircle, AlertTriangle, Play } from 'lucide-react'

export interface CustomRunResult {
  status: string
  isCustom?: boolean
  expectedAvailable?: boolean
  executionTime?: number
  memory?: number
  error?: string
  message?: string
  testResults?: {
    input: string
    expectedOutput: string | null
    actualOutput: string
    passed: boolean | null
    executionTime?: number
    memory?: number
    status?: string
    stderr?: string | null
  }[]
}

interface Props {
  mode: 'examples' | 'custom'
  onModeChange: (m: 'examples' | 'custom') => void
  customInput: string
  onCustomInputChange: (v: string) => void
  onResetInput: () => void
  onRun: () => void
  running: boolean
  result: CustomRunResult | null
  signedIn: boolean
  children: React.ReactNode // the existing "Example cases" console
}

const MAX_INPUT = 10000

const Block: React.FC<{ label: string; tone?: 'default' | 'ok' | 'bad'; children: React.ReactNode }> = ({ label, tone = 'default', children }) => (
  <div>
    <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">{label}</div>
    <div
      className={`rounded-lg border px-3 py-2 ${
        tone === 'ok'
          ? 'border-green-300 bg-green-50 dark:border-green-500/30 dark:bg-green-500/5'
          : tone === 'bad'
            ? 'border-red-300 bg-red-50 dark:border-red-500/30 dark:bg-red-500/5'
            : 'border-gray-200 bg-gray-50 dark:border-white/10 dark:bg-ink-900'
      }`}
    >
      {children}
    </div>
  </div>
)

const Lines: React.FC<{ text: string; against?: string | null; empty: string }> = ({ text, against, empty }) => {
  if (!text) return <span className="text-sm italic text-gray-500">{empty}</span>
  const mine = text.split('\n')
  const other = against == null ? null : against.split('\n')
  return (
    <pre className="whitespace-pre-wrap break-all font-mono text-sm text-gray-800 dark:text-gray-200">
      {mine.map((ln, i) => {
        const differs = other !== null && (other[i] ?? '').trimEnd() !== ln.trimEnd()
        return (
          <div key={i} className={differs ? '-mx-3 bg-red-500/15 px-3 text-red-700 dark:text-red-300' : ''}>
            {ln || '\u00A0'}
          </div>
        )
      })}
    </pre>
  )
}

const ConsoleDock: React.FC<Props> = ({ mode, onModeChange, customInput, onCustomInputChange, onResetInput, onRun, running, result, signedIn, children }) => {
  const seg = (m: 'examples' | 'custom', label: string, icon: React.ReactNode) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => onModeChange(m)}
      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 ${
        mode === m ? 'bg-white text-gray-900 shadow-sm dark:bg-gold-500 dark:text-black' : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
      }`}
    >
      {icon}
      {label}
    </button>
  )

  const r = result?.testResults?.[0]
  const failedToRun = result && !r?.actualOutput && (result.error || (r?.stderr && r.status !== 'Accepted'))

  return (
    <div>
      <div className="flex items-center justify-between gap-2 border-b border-gray-200 bg-gray-50 px-3 py-2 dark:border-white/10 dark:bg-ink-900">
        <div role="tablist" aria-label="Console mode" className="inline-flex rounded-lg bg-gray-200/70 p-0.5 dark:bg-white/5">
          {seg('examples', 'Example cases', <ListChecks className="h-3.5 w-3.5" />)}
          {seg('custom', 'Custom input', <Terminal className="h-3.5 w-3.5" />)}
        </div>
        {mode === 'custom' && (
          <button
            type="button"
            onClick={onResetInput}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 dark:text-gray-400 dark:hover:bg-white/10"
            title="Reset to the first example input"
          >
            <RotateCcw className="h-3 w-3" />
            Use example
          </button>
        )}
      </div>

      {mode === 'examples' ? (
        children
      ) : (
        <div className="space-y-3 p-3" data-testid="custom-panel">
          <div>
            <label htmlFor="ct-custom-input" className="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              <span>Input (stdin)</span>
              <span className={`normal-case tabular-nums ${customInput.length > MAX_INPUT ? 'text-red-600' : ''}`}>
                {customInput.length.toLocaleString()} / {MAX_INPUT.toLocaleString()}
              </span>
            </label>
            <textarea
              id="ct-custom-input"
              value={customInput}
              onChange={(e) => onCustomInputChange(e.target.value)}
              spellCheck={false}
              rows={4}
              placeholder="Enter input exactly as the judge feeds it on stdin"
              className="w-full resize-y rounded-lg border border-gray-200 bg-white p-2.5 font-mono text-sm text-gray-900 placeholder-gray-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/40 dark:border-white/10 dark:bg-ink-900 dark:text-gray-100 dark:placeholder-gray-600"
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Runs your code on this input and compares it with the reference solution.
              </p>
              <button
                type="button"
                onClick={onRun}
                disabled={running || !signedIn || customInput.length > MAX_INPUT}
                title={signedIn ? 'Run with custom input (Ctrl/Cmd + \')' : 'Please login to run code'}
                className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-green-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                Run custom
              </button>
            </div>
          </div>

          {running && !result && <p className="text-center text-sm text-gray-500 dark:text-gray-400">Running your code…</p>}

          {result && (
            <div className="space-y-3" data-testid="custom-result">
              <div
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${
                  r?.passed === true
                    ? 'border-green-300 bg-green-50 text-green-800 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-300'
                    : r?.passed === false || result.error
                      ? 'border-red-300 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300'
                      : 'border-gold-300 bg-gold-50 text-gold-800 dark:border-gold-500/30 dark:bg-gold-500/10 dark:text-gold-300'
                }`}
              >
                {r?.passed === true ? <CheckCircle2 className="h-5 w-5" /> : r?.passed === false || result.error ? <XCircle className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
                <div className="min-w-0">
                  <div className="text-sm font-bold">
                    {result.error
                      ? result.status
                      : r?.passed === true
                        ? 'Matches expected output'
                        : r?.passed === false
                          ? 'Output differs from expected'
                          : 'Ran successfully'}
                  </div>
                  {!result.error && (
                    <div className="text-xs opacity-80">
                      {Math.round(r?.executionTime || result.executionTime || 0)} ms · {Math.round(r?.memory || result.memory || 0)} KB
                      {r?.passed === null && ' · no reference output available to compare'}
                    </div>
                  )}
                </div>
              </div>

              <Block label="Input">
                <Lines text={r?.input ?? customInput} empty="(empty)" />
              </Block>
              <Block label="Your output" tone={r?.passed === true ? 'ok' : r?.passed === false ? 'bad' : 'default'}>
                <Lines text={r?.actualOutput || ''} against={r?.expectedOutput ?? null} empty="(no output)" />
              </Block>
              {result.expectedAvailable !== false && r?.expectedOutput != null ? (
                <Block label="Expected" tone="ok">
                  <Lines text={r.expectedOutput} empty="(empty)" />
                </Block>
              ) : (
                <p className="text-xs italic text-gray-500 dark:text-gray-400">Expected output is not available for this input (no reference solution, or it could not run on it).</p>
              )}
              {(failedToRun || (r?.stderr && r.passed !== true)) && (
                <Block label={result.status === 'Compilation Error' ? 'Compile error' : 'Error output'} tone="bad">
                  <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-red-700 dark:text-red-300">{r?.stderr || result.error}</pre>
                </Block>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default ConsoleDock
