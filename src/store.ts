import { type Draft, draftSchema } from "./model"

// Each draft has its own key, so two open tabs don't overwrite each other's resumes.
const PREFIX = "prezenta-resume:draft:"

export function loadDrafts(): Draft[] {
  const found: { draft: Draft; at: number }[] = []
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(PREFIX)) continue
      try {
        const { at, ...rest } = JSON.parse(localStorage.getItem(key)!)
        found.push({ draft: draftSchema.parse(rest), at: Number(at) || 0 })
      } catch (error) {
        console.error("[STORE] skipped an unreadable draft", key, error)
      }
    }
  } catch { /* storage is blocked; the app still works, without saving */ }
  return found.sort((a, b) => b.at - a.at).map(f => f.draft)
}

/** Returns false when the browser refused to save. */
export function saveDraft(draft: Draft): boolean {
  try {
    localStorage.setItem(PREFIX + draft.id, JSON.stringify({ ...draft, at: Date.now() }))
    return true
  } catch { return false }
}

export function deleteDraft(id: string) {
  try { localStorage.removeItem(PREFIX + id) } catch { /* nothing was stored */ }
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement("a"), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export const fileName = (name: string, ext: string) =>
  `${name.trim().replace(/[\\/:*?"<>|\s]+/g, "-") || "My"}-Resume.${ext}`
