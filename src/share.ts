import { type Draft, draftSchema, printable } from "./model"

// A share link carries the whole resume, compressed, after the "#". Browsers never send that
// part to a server, so the resume is only seen by people who have the link.

const PREFIX = "#r="
const MAX_BYTES = 500_000 // stops a crafted link from unpacking into something huge

async function pipe(bytes: Uint8Array<ArrayBuffer>, through: GenericTransformStream, limit = Infinity) {
  const reader = new Blob([bytes]).stream().pipeThrough(through).getReader() as ReadableStreamDefaultReader<Uint8Array>
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > limit) { await reader.cancel(); throw new Error("Too large") }
    chunks.push(value)
  }
  const out = new Uint8Array(size)
  let at = 0
  for (const c of chunks) { out.set(c, at); at += c.length }
  return out
}

/** What goes into a link: no hidden entries, no job description, no private draft title. */
export function shareable(draft: Draft, includeContact: boolean): Draft {
  const resume = printable(draft.resume)
  return {
    ...draft, id: "shared", title: "", job: "",
    resume: includeContact ? resume : { ...resume, email: "", phone: "" },
  }
}

export async function encodeShare(draft: Draft, includeContact: boolean): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(shareable(draft, includeContact)))
  const packed = await pipe(json, new CompressionStream("deflate-raw"))
  let bin = ""
  for (const b of packed) bin += String.fromCharCode(b)
  return PREFIX + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

export const isShareHash = (hash: string) => hash.startsWith(PREFIX)

export async function decodeShare(hash: string): Promise<Draft> {
  const bin = atob(hash.slice(PREFIX.length).replace(/-/g, "+").replace(/_/g, "/"))
  const packed = Uint8Array.from(bin, c => c.charCodeAt(0))
  const json = await pipe(packed, new DecompressionStream("deflate-raw"), MAX_BYTES)
  return draftSchema.parse(JSON.parse(new TextDecoder().decode(json)))
}
