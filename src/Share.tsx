import { useEffect, useRef, useState } from "react"
import type { Draft } from "./model"
import { encodeShare } from "./share"

export function ShareDialog({ draft, onClose }: { draft: Draft; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [contact, setContact] = useState(true)
  const [link, setLink] = useState("")
  const [status, setStatus] = useState("")

  useEffect(() => { dialog.current?.showModal() }, [])
  useEffect(() => {
    let stale = false
    setStatus("")
    encodeShare(draft, contact).then(
      hash => { if (!stale) setLink(location.origin + location.pathname + hash) },
      error => { console.error("[SHARE]", error); if (!stale) setStatus("The link couldn't be made in this browser. Send the PDF instead.") },
    )
    return () => { stale = true }
  }, [draft, contact])

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setStatus("Link copied")
    } catch {
      input.current?.select()
      setStatus("Press Ctrl+C or Cmd+C to copy")
    }
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="share-title">
      <h2 id="share-title">Share a link</h2>
      <p>Anyone with this link can read your resume and download the PDF.</p>
      <label className="check">
        <input type="checkbox" checked={contact} onChange={e => setContact(e.target.checked)} />
        Include my email and phone
      </label>
      <div className="row">
        <input ref={input} readOnly aria-label="Share link" value={link} onFocus={e => e.target.select()} />
        <button type="button" className="primary" onClick={copy} disabled={!link}>Copy link</button>
      </div>
      <p role="status" className="status">{status}</p>
      <ul className="muted">
        <li>The resume is stored inside the link, not on a server. That's why it's long.</li>
        <li>It's a snapshot. Later edits need a new link, and a link you've sent can't be switched off.</li>
        {link.length > 8000 ? <li><strong>This link is very long, and some apps may cut it off. The PDF is safer.</strong></li> : null}
      </ul>
      <button type="button" onClick={() => dialog.current?.close()}>Close</button>
    </dialog>
  )
}
