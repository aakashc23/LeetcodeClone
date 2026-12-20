import React, { useCallback, useEffect, useRef, useState } from "react"
import axios from "axios"
import { Lightbulb, X, Loader2, ShieldCheck } from "lucide-react"
import { API_URL } from "../config/api"

interface Props {
  problemId: string
  code: string
  language: string
  token: string | null
}
interface HintItem { text: string; level: number; source: string }

const LEVELS = [
  { n: 1, label: "Nudge" },
  { n: 2, label: "Technique" },
  { n: 3, label: "Idea" },
]
const IDLE_MS = 30000 // suggest a hint after 30s without typing
const AUTO_GAP_MS = 90000 // …but never more than once every 90s

/**
 * Guarded-mode hint assistant. It looks at the code the user is currently writing and returns a tailored
 * hint. The server guarantees it never contains code or the full solution.
 */
const SmartHintPanel: React.FC<Props> = ({ problemId, code, language, token }) => {
  const [open, setOpen] = useState(false)
  const [hints, setHints] = useState<HintItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [auto, setAuto] = useState(true)
  const [level, setLevel] = useState(1)
  const [badge, setBadge] = useState(false)

  const codeRef = useRef(code)
  const lastHintedCode = useRef("")
  const lastAuto = useRef(0)
  const busy = useRef(false)
  const hintsRef = useRef<HintItem[]>([])
  codeRef.current = code
  hintsRef.current = hints

  const request = useCallback(
    async (lvl: number, isAuto = false) => {
      if (!token || busy.current) return
      busy.current = true
      setLoading(true)
      setError("")
      try {
        const snapshot = codeRef.current
        const res = await axios.post(
          `${API_URL}/hints`,
          { problemId, code: snapshot, language, level: lvl, previousHints: hintsRef.current.map((h) => h.text) },
          { headers: { Authorization: `Bearer ${token}` } }
        )
        lastHintedCode.current = snapshot
        setHints((h) => [...h, { text: res.data.hint, level: res.data.level, source: res.data.source }])
        if (isAuto) setBadge(true)
      } catch (e: any) {
        if (!isAuto) setError(e?.response?.data?.message || "Could not get a hint right now.")
      } finally {
        busy.current = false
        setLoading(false)
      }
    },
    [token, problemId, language]
  )

  // proactive hint when the user pauses after changing their code
  useEffect(() => {
    if (!auto || !token || !problemId) return
    const changed = code.trim() !== lastHintedCode.current.trim()
    if (!changed || code.trim().length < 15) return
    const t = setTimeout(() => {
      if (Date.now() - lastAuto.current < AUTO_GAP_MS) return
      lastAuto.current = Date.now()
      request(1, true)
    }, IDLE_MS)
    return () => clearTimeout(t)
  }, [code, auto, token, problemId, request])

  // new problem => fresh state
  useEffect(() => {
    setHints([])
    lastHintedCode.current = ""
    setBadge(false)
    setLevel(1)
  }, [problemId])

  if (!token) return null

  return (
    <>
      <button
        onClick={() => { setOpen((o) => !o); setBadge(false) }}
        className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-full bg-gold-500 px-4 py-3 text-sm font-semibold text-black shadow-gold-glow hover:bg-gold-400 focus:outline-none focus:ring-4 focus:ring-gold-400/60 md:bottom-8 md:left-8"
        title="Smart hints (guarded mode — never reveals the answer)"
        aria-label="Open smart hints"
      >
        <Lightbulb className="h-5 w-5" /> Hint
        {badge && <span className="absolute -right-1 -top-1 h-3 w-3 animate-ping rounded-full bg-red-500" />}
      </button>

      {open && (
        <div className="fixed bottom-20 left-4 z-50 flex max-h-[70vh] w-[min(92vw,380px)] flex-col rounded-xl border border-gray-200 bg-white shadow-2xl dark:border-gold-500/40 dark:bg-ink-900 md:bottom-24 md:left-8">
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-2 dark:border-ink-600">
            <div>
              <div className="flex items-center gap-1 font-semibold text-gray-900 dark:text-white"><Lightbulb className="h-4 w-4 text-gold-600 dark:text-gold-400" /> Smart Hints</div>
              <div className="flex items-center gap-1 text-[11px] text-green-600"><ShieldCheck className="h-3 w-3" /> Guarded mode: no code, no answers</div>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close hints" className="text-gray-500 hover:text-gray-900 dark:hover:text-white"><X className="h-4 w-4" /></button>
          </div>

          <div className="flex-1 space-y-2 overflow-auto px-4 py-3 text-sm">
            {hints.length === 0 && !loading && (
              <p className="text-gray-500 dark:text-gray-400">Stuck? Pick how much help you want. Hints are tailored to the code you've written so far.</p>
            )}
            {hints.map((h, i) => (
              <div key={i} className="rounded-lg border-l-4 border-gold-500 bg-amber-50 p-2 text-gray-800 dark:bg-ink-700 dark:text-gray-100">
                <div className="mb-0.5 text-[11px] font-medium uppercase tracking-wide text-gold-700 dark:text-gold-400">
                  Hint {i + 1} · {LEVELS[h.level - 1]?.label}
                </div>
                {h.text}
              </div>
            ))}
            {loading && <div className="flex items-center gap-2 text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Reading your code…</div>}
            {error && <p className="text-red-500" role="alert">{error}</p>}
          </div>

          <div className="border-t border-gray-200 px-4 py-3 dark:border-ink-600">
            <div className="mb-2 flex gap-1">
              {LEVELS.map((l) => (
                <button
                  key={l.n}
                  onClick={() => setLevel(l.n)}
                  className={`flex-1 rounded px-2 py-1 text-xs font-medium ${level === l.n ? "bg-gold-500 text-black" : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-ink-700 dark:text-gray-200"}`}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <button
              disabled={loading}
              onClick={() => request(level)}
              className="w-full rounded-lg bg-gold-500 py-2 text-sm font-semibold text-black hover:bg-gold-400 disabled:opacity-60"
            >
              {loading ? "Thinking…" : "Get a hint for my code"}
            </button>
            <label className="mt-2 flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
              <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
              Suggest a hint automatically when I pause
            </label>
          </div>
        </div>
      )}
    </>
  )
}

export default SmartHintPanel
