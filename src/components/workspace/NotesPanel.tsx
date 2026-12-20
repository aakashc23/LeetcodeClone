import React, { useCallback, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import { Eye, Lock, NotebookPen, Pencil } from 'lucide-react'
import { API_URL } from '../../config/api'
import MarkdownView from '../discuss/MarkdownView'
import { formatAgo } from './drafts'

const MAX = 20000

interface Props {
  problemId: string
  token: string | null
  onHasNoteChange?: (has: boolean) => void
}

type Status = 'idle' | 'dirty' | 'saving' | 'saved' | 'error'

const NotesPanel: React.FC<Props> = ({ problemId, token, onHasNoteChange }) => {
  const [content, setContent] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [mode, setMode] = useState<'write' | 'preview'>('write')
  const [status, setStatus] = useState<Status>('idle')
  const [savedAt, setSavedAt] = useState<Date | null>(null)
  const [, setTick] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latest = useRef('')
  const dirty = useRef(false)

  const headers = { Authorization: `Bearer ${token}` }

  const save = useCallback(
    async (value: string) => {
      if (!token) return
      setStatus('saving')
      try {
        const res = await axios.put(`${API_URL}/workspace/notes/${problemId}`, { content: value }, { headers: { Authorization: `Bearer ${token}` } })
        if (latest.current === value) dirty.current = false
        setSavedAt(res.data?.updatedAt ? new Date(res.data.updatedAt) : value.trim() ? new Date() : null)
        setStatus(value.trim() ? 'saved' : 'idle')
        onHasNoteChange?.(!!value.trim())
      } catch {
        setStatus('error')
      }
    },
    [problemId, token, onHasNoteChange],
  )

  // Load
  useEffect(() => {
    let cancelled = false
    setLoaded(false)
    setStatus('idle')
    dirty.current = false
    if (!token) {
      setLoaded(true)
      return
    }
    axios
      .get(`${API_URL}/workspace/notes/${problemId}`, { headers })
      .then((r) => {
        if (cancelled) return
        setContent(r.data.content || '')
        latest.current = r.data.content || ''
        setSavedAt(r.data.updatedAt ? new Date(r.data.updatedAt) : null)
        if (r.data.content) setStatus('saved')
      })
      .catch(() => !cancelled && setStatus('error'))
      .finally(() => !cancelled && setLoaded(true))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problemId, token])

  // Flush pending save when leaving the tab / problem.
  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current)
      if (dirty.current && token) {
        axios.put(`${API_URL}/workspace/notes/${problemId}`, { content: latest.current }, { headers: { Authorization: `Bearer ${token}` } }).catch(() => {})
      }
    }
  }, [problemId, token])

  // Keep "x ago" fresh
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 30000)
    return () => clearInterval(t)
  }, [])

  const onChange = (value: string) => {
    const v = value.slice(0, MAX)
    setContent(v)
    latest.current = v
    dirty.current = true
    setStatus('dirty')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => save(v), 800)
  }

  if (!token) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-gold-300/50 bg-white px-6 py-12 text-center dark:border-gold-500/20 dark:bg-ink-800">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gold-100 text-gold-700 dark:bg-gold-500/10 dark:text-gold-400">
          <Lock className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Private notes</h3>
        <p className="mt-1 max-w-sm text-sm text-gray-600 dark:text-gray-400">
          Jot down your approach, edge cases and mistakes. Only you can see them. Sign in to start taking notes.
        </p>
        <Link to="/login" className="btn-gold mt-5 inline-flex items-center rounded-lg px-4 py-2 text-sm font-semibold">
          Sign in
        </Link>
      </div>
    )
  }

  const statusText =
    status === 'saving' ? 'Saving…' : status === 'dirty' ? 'Unsaved changes…' : status === 'error' ? 'Could not save. Retrying on next edit.' : status === 'saved' && savedAt ? `Saved · ${formatAgo(savedAt)}` : 'Only visible to you'

  const tabBtn = (m: 'write' | 'preview', label: string, icon: React.ReactNode) => (
    <button
      type="button"
      onClick={() => setMode(m)}
      aria-pressed={mode === m}
      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 ${
        mode === m ? 'bg-gold-500 text-black shadow-sm' : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
      }`}
    >
      {icon}
      {label}
    </button>
  )

  return (
    <div className="flex min-h-[22rem] flex-col rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-ink-800">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-4 py-3 dark:border-white/10">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
          <NotebookPen className="h-4 w-4 text-gold-600 dark:text-gold-400" />
          My notes
        </h3>
        <div className="inline-flex rounded-lg bg-gray-100 p-0.5 dark:bg-white/5" role="group" aria-label="Notes mode">
          {tabBtn('write', 'Write', <Pencil className="h-3 w-3" />)}
          {tabBtn('preview', 'Preview', <Eye className="h-3 w-3" />)}
        </div>
      </div>

      <div className="flex-1 p-4">
        {!loaded ? (
          <div className="space-y-2" aria-busy="true">
            <div className="h-4 w-1/2 animate-pulse rounded bg-gray-200 dark:bg-white/10" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-gray-200 dark:bg-white/10" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-gray-200 dark:bg-white/10" />
          </div>
        ) : mode === 'write' ? (
          <textarea
            value={content}
            onChange={(e) => onChange(e.target.value)}
            aria-label="Private notes for this problem"
            placeholder={'Approach, complexity, pitfalls…\n\nMarkdown is supported: **bold**, `code`, lists and ``` fenced blocks.'}
            maxLength={MAX}
            className="h-72 w-full resize-y rounded-xl border border-gray-200 bg-gray-50 p-3 font-mono text-sm leading-relaxed text-gray-900 placeholder-gray-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/40 dark:border-white/10 dark:bg-ink-900 dark:text-gray-100 dark:placeholder-gray-600"
          />
        ) : content.trim() ? (
          <div className="min-h-[18rem] rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-white/10 dark:bg-ink-900">
            <MarkdownView content={content} />
          </div>
        ) : (
          <div className="flex min-h-[18rem] items-center justify-center rounded-xl border border-dashed border-gray-300 text-sm text-gray-500 dark:border-white/15 dark:text-gray-500">
            Nothing to preview yet. Switch to Write and add a note.
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-gray-200 px-4 py-2 text-xs dark:border-white/10" aria-live="polite">
        <span className={status === 'error' ? 'text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'}>{statusText}</span>
        <span className={`tabular-nums ${content.length > MAX * 0.95 ? 'text-amber-600 dark:text-amber-400' : 'text-gray-500 dark:text-gray-400'}`}>
          {content.length.toLocaleString()} / {MAX.toLocaleString()}
        </span>
      </div>
    </div>
  )
}

export default NotesPanel
