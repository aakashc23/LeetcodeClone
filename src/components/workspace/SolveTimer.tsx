import React, { useEffect, useState } from 'react'
import { Pause, Play, RotateCcw, Timer } from 'lucide-react'

export interface TimerState {
  elapsedMs: number // accumulated while paused
  startedAt: number | null // epoch ms when running, otherwise null
}

const key = (problemId: string) => `ct:timer:${problemId}`
const VIS_KEY = 'ct:timer:visible'

function read(problemId: string): TimerState {
  try {
    const raw = localStorage.getItem(key(problemId))
    if (raw) {
      const p = JSON.parse(raw)
      if (typeof p.elapsedMs === 'number') {
        return { elapsedMs: Math.max(0, p.elapsedMs), startedAt: typeof p.startedAt === 'number' ? p.startedAt : null }
      }
    }
  } catch {
    /* ignore */
  }
  return { elapsedMs: 0, startedAt: null }
}

/** Per-problem stopwatch; survives reloads (running timers keep counting). */
export function useSolveTimer(problemId: string | undefined) {
  const [state, setState] = useState<TimerState>({ elapsedMs: 0, startedAt: null })
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return localStorage.getItem(VIS_KEY) === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    if (problemId) setState(read(problemId))
  }, [problemId])

  const persist = (next: TimerState) => {
    setState(next)
    if (!problemId) return
    try {
      localStorage.setItem(key(problemId), JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }

  const toggleRun = () => {
    if (state.startedAt) persist({ elapsedMs: state.elapsedMs + (Date.now() - state.startedAt), startedAt: null })
    else persist({ elapsedMs: state.elapsedMs, startedAt: Date.now() })
  }
  const reset = () => persist({ elapsedMs: 0, startedAt: null })
  const toggleVisible = () => {
    setVisible((v) => {
      try {
        localStorage.setItem(VIS_KEY, v ? '0' : '1')
      } catch {
        /* ignore */
      }
      return !v
    })
  }
  return { state, visible, toggleRun, reset, toggleVisible }
}

const fmt = (ms: number) => {
  const total = Math.floor(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

interface Props {
  timer: ReturnType<typeof useSolveTimer>
  compact?: boolean
}

const SolveTimer: React.FC<Props> = ({ timer, compact }) => {
  const { state, visible, toggleRun, reset, toggleVisible } = timer
  const [, setTick] = useState(0)
  const running = state.startedAt !== null

  useEffect(() => {
    if (!running || !visible) return
    const t = setInterval(() => setTick((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [running, visible])

  const elapsed = state.elapsedMs + (state.startedAt ? Date.now() - state.startedAt : 0)
  const btn =
    'inline-flex h-7 w-7 items-center justify-center rounded-md text-gray-500 hover:bg-gray-200 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-gray-100'

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={toggleVisible}
        aria-label={visible ? 'Hide solve timer' : 'Show solve timer'}
        aria-pressed={visible}
        title={visible ? 'Hide timer' : 'Show timer'}
        className={`${btn} ${running ? 'text-gold-600 dark:text-gold-400' : ''}`}
      >
        <Timer className="h-4 w-4" />
      </button>
      {visible && (
        <div
          className={`flex items-center gap-0.5 rounded-lg border border-gray-200 bg-white px-1.5 py-0.5 dark:border-white/10 dark:bg-ink-800 ${
            compact ? 'text-xs' : 'text-sm'
          }`}
          role="timer"
          aria-label="Solve timer"
        >
          <span
            className={`min-w-[3.2rem] text-center font-mono font-semibold tabular-nums ${
              running ? 'text-gold-700 dark:text-gold-400' : 'text-gray-700 dark:text-gray-300'
            }`}
          >
            {fmt(elapsed)}
          </span>
          <button type="button" onClick={toggleRun} aria-label={running ? 'Pause timer' : 'Start timer'} className={btn}>
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <button type="button" onClick={reset} aria-label="Reset timer" className={btn}>
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}

export default SolveTimer
