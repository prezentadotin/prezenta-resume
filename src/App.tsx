import { useEffect, useRef, useState } from "react"
import { Design } from "./Design"
import { Editor } from "./Editor"
import { toJsonResume } from "./jsonresume"
import { type Draft, type Resume, newDraft, printable } from "./model"
import { Preview, loadEngine } from "./Preview"
import { ShareDialog } from "./Share"
import { decodeShare, isShareHash } from "./share"
import { Start } from "./Start"
import { deleteDraft, download, fileName, loadDrafts, saveDraft } from "./store"
import { Tailor } from "./Tailor"
import { Notice, Tabs } from "./ui"

async function downloadPdf(draft: Draft) {
  const { renderPdf } = await loadEngine()
  download(await renderPdf(draft), fileName(draft.resume.name, "pdf"))
}

export function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const update = () => setHash(location.hash)
    addEventListener("hashchange", update)
    return () => removeEventListener("hashchange", update)
  }, [])
  return isShareHash(hash) ? <Shared key={hash} hash={hash} /> : <Workspace />
}

function DownloadButton({ draft }: { draft: Draft }) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle")
  return (
    <button type="button" className="primary" disabled={state === "busy"} onClick={async () => {
      setState("busy")
      try { await downloadPdf(draft); setState("idle") }
      catch (error) { console.error("[DOWNLOAD]", error); setState("failed") }
    }}>
      {state === "busy" ? "Preparing…" : state === "failed" ? "Failed. Try again" : "Download PDF"}
    </button>
  )
}

function Shared({ hash }: { hash: string }) {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    decodeShare(hash).then(setDraft, error => { console.error("[SHARED]", error); setFailed(true) })
  }, [hash])
  useEffect(() => { document.title = draft?.resume.name ? `${draft.resume.name} – Resume` : "Prezenta Resume" }, [draft])

  if (failed) {
    return (
      <main className="start">
        <h1>This link is incomplete.</h1>
        <p className="lede">Part of it was probably cut off when it was sent. Ask for the link again, or for the PDF.</p>
        <a className="button" href="./">Make your own resume</a>
      </main>
    )
  }
  return (
    <div className="shared">
      <header className="topbar">
        <h1>{draft?.resume.name || "Resume"}</h1>
        {draft ? <DownloadButton draft={draft} /> : null}
      </header>
      <main>{draft ? <Preview draft={draft} readOnly /> : null}</main>
      <footer className="muted">Made with <a href="./">Prezenta Resume</a></footer>
    </div>
  )
}

function Workspace() {
  const [drafts, setDrafts] = useState(loadDrafts)
  const [openId, setOpenId] = useState<string | null>(null)
  const [tab, setTab] = useState<"content" | "tailor" | "design">("content")
  const [pane, setPane] = useState<"edit" | "preview">("edit")
  const [sharing, setSharing] = useState(false)
  const [unsaved, setUnsaved] = useState(false)
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null)
  const timer = useRef(0)
  const draft = drafts.find(d => d.id === openId)

  function say(text: string, undo?: () => void) {
    clearTimeout(timer.current)
    setToast({ text, undo })
    timer.current = window.setTimeout(() => setToast(null), 9000)
  }
  function update(next: Draft) {
    setDrafts(all => all.map(d => (d.id === next.id ? next : d)))
    setUnsaved(!saveDraft(next))
  }
  function create(next: Draft) {
    setDrafts(all => [next, ...all])
    setUnsaved(!saveDraft(next))
    setOpenId(next.id)
    setTab("content")
    setPane("edit")
  }

  if (!draft) return <Start drafts={drafts} onOpen={setOpenId} onCreate={create} />

  const setResume = (resume: Resume) => update({ ...draft, resume })

  return (
    <div className="workspace" data-pane={pane}>
      <header className="topbar">
        <button type="button" className="home" onClick={() => { setToast(null); setOpenId(null) }}>All resumes</button>
        <input className="title" aria-label="Name of this version" value={draft.title} onChange={e => update({ ...draft, title: e.target.value })} />
        <div className="actions">
          <details className="menu">
            <summary>More</summary>
            <div onClick={e => (e.currentTarget.parentElement as HTMLDetailsElement).open = false}>
              <button type="button" onClick={() => create({ ...newDraft(`${draft.title} (copy)`, structuredClone(draft.resume)), template: draft.template, accent: draft.accent, pageSize: draft.pageSize })}>Duplicate</button>
              <button type="button" onClick={() => download(new Blob([JSON.stringify(toJsonResume(printable(draft.resume)), null, 2)], { type: "application/json" }), fileName(draft.resume.name, "json"))}>Save as JSON Resume</button>
              <button type="button" className="danger" onClick={() => {
                if (!confirm(`Delete "${draft.title || "Untitled"}"? This can't be undone.`)) return
                deleteDraft(draft.id)
                setDrafts(all => all.filter(d => d.id !== draft.id))
                setOpenId(null)
              }}>Delete this resume</button>
            </div>
          </details>
          <button type="button" onClick={() => setSharing(true)}>Share</button>
          <DownloadButton draft={draft} />
        </div>
      </header>

      <Tabs label="Show" value={pane} onChange={setPane} tabs={[["edit", "Edit"], ["preview", "Preview"]]} />

      <main>
        <div className="side">
          <Tabs label="Editor section" value={tab} onChange={setTab} tabs={[["content", "Content"], ["tailor", "Match a job"], ["design", "Design"]]} />
          {unsaved ? <Notice tone="error">This browser isn't saving your work. Download the PDF, or save a JSON Resume file from the More menu, before you close the page.</Notice> : null}
          {tab === "content" ? <Editor key={draft.id} resume={draft.resume} onChange={setResume} onRemove={(before, what) => say(`Removed ${what}`, () => setResume(before))} /> : null}
          {tab === "tailor" ? (
            <Tailor key={draft.id} draft={draft} onChange={update} onTailored={({ resume, changes }) => {
              const { id: _, ...rest } = draft
              create({ ...newDraft("", resume), ...rest, title: `${draft.title} (tailored)`, resume })
              say(`This is the new copy. ${changes.join(". ")}.`)
            }} />
          ) : null}
          {tab === "design" ? <Design draft={draft} onChange={update} /> : null}
        </div>
        <Preview draft={draft} />
      </main>

      {sharing ? <ShareDialog draft={draft} onClose={() => setSharing(false)} /> : null}
      {toast ? (
        <div className="toast" role="status">
          <span>{toast.text}</span>
          {toast.undo ? <button type="button" onClick={() => { toast.undo!(); setToast(null) }}>Undo</button> : null}
          <button type="button" onClick={() => setToast(null)}>Close</button>
        </div>
      ) : null}
    </div>
  )
}
