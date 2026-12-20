// Local, per-problem code drafts and small workspace preferences (all localStorage, guest friendly).

const draftKey = (problemId: string, language: string) => `ct:draft:${problemId}:${language}`
const langKey = (problemId: string) => `ct:lang:${problemId}`
const customKey = (problemId: string) => `ct:custom:${problemId}`

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function safeSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* storage full / blocked: drafts are best effort */
  }
}
function safeRemove(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}

export const loadDraft = (problemId: string, language: string): string | null => safeGet(draftKey(problemId, language))
export const clearDraft = (problemId: string, language: string) => safeRemove(draftKey(problemId, language))

/** Saves the draft, or removes it when it is identical to the starter template. */
export function saveDraft(problemId: string, language: string, code: string, template: string) {
  if (code === template) safeRemove(draftKey(problemId, language))
  else safeSet(draftKey(problemId, language), code)
}

export const loadLastLanguage = (problemId: string): string | null => safeGet(langKey(problemId))
export const saveLastLanguage = (problemId: string, language: string) => safeSet(langKey(problemId), language)

export const loadCustomInput = (problemId: string): string | null => safeGet(customKey(problemId))
export const saveCustomInput = (problemId: string, value: string) => safeSet(customKey(problemId), value)

export const SUPPORTED_LANGUAGES = ['cpp', 'java', 'python', 'c']

export function formatAgo(date: Date | string | number | null | undefined): string {
  if (!date) return ''
  const diff = Math.max(0, Date.now() - new Date(date).getTime())
  const s = Math.floor(diff / 1000)
  if (s < 10) return 'just now'
  if (s < 60) return `${s}s ago`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}
