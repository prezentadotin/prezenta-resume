import { fromJsonResume } from "./jsonresume"
import type { Resume } from "./model"

const BASE = (import.meta.env?.VITE_PREZENTA_URL ?? "https://www.prezenta.in").replace(/\/$/, "")

/** Accepts "alex", "@alex" or a pasted portfolio address. */
export function parseUsername(input: string): string | null {
  const s = input.trim().replace(/^@/, "").replace(/^https?:\/\//i, "")
  const name = (s.includes("/") ? s.split("/")[1] : s)?.split(/[?#]/)[0].toLowerCase()
  return name && /^[a-z0-9_-]{2,40}$/.test(name) ? name : null
}

export async function importFromPrezenta(input: string): Promise<Resume> {
  const username = parseUsername(input)
  if (!username) throw new Error("Enter your Prezenta username or portfolio address, like prezenta.in/alex.")
  let res: Response
  try {
    res = await fetch(`${BASE}/api/resume/${username}`)
  } catch {
    throw new Error("Couldn't reach Prezenta. Check your connection and try again.")
  }
  if (res.status === 404) throw new Error(`No Prezenta portfolio found for "${username}".`)
  if (res.status === 429) throw new Error("Too many imports in a short time. Wait a few minutes and try again.")
  if (!res.ok) throw new Error("Prezenta couldn't send that portfolio. Try again in a minute.")
  return fromJsonResume(await res.json())
}
