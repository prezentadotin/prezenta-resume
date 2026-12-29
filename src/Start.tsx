import { type FormEvent, useState } from "react"
import { EXAMPLE } from "./example"
import { fromJsonResume } from "./jsonresume"
import { type Draft, type Resume, emptyResume, newDraft } from "./model"
import { importFromPrezenta } from "./prezenta"
import { Field, Notice } from "./ui"

export function Start({ drafts, onOpen, onCreate }: { drafts: Draft[]; onOpen: (id: string) => void; onCreate: (d: Draft) => void }) {
  const [username, setUsername] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function run(load: () => Promise<Resume>, title: (r: Resume) => string) {
    setBusy(true)
    setError("")
    try {
      const resume = await load()
      onCreate(newDraft(title(resume), resume))
    } catch (e) {
      console.error("[IMPORT]", e)
      setError(e instanceof SyntaxError ? "That file couldn't be read. Choose a JSON Resume file." : (e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const named = (r: Resume) => (r.name ? `${r.name}'s resume` : "My resume")

  return (
    <main className="start">
      <p className="brand"><img src="./icon.svg" alt="" width="28" height="28" /> Prezenta Resume</p>
      <h1>Your portfolio is already half a resume.</h1>
      <p className="lede">Bring in your projects, skills and experience, match them to a job, and download a PDF that scanners can read.</p>

      <form
        className="import" noValidate
        onSubmit={(e: FormEvent) => { e.preventDefault(); void run(() => importFromPrezenta(username), named) }}
      >
        <Field label="Prezenta username or address" placeholder="prezenta.in/yourname" autoCapitalize="none" spellCheck={false}
          value={username} onChange={e => setUsername(e.target.value)} />
        <button className="primary" disabled={busy}>{busy ? "Bringing it in…" : "Import portfolio"}</button>
      </form>
      {error ? <Notice tone="error">{error}</Notice> : null}

      <div className="others">
        <span className="muted">No portfolio?</span>
        <button type="button" onClick={() => onCreate(newDraft("My resume", emptyResume()))}>Start blank</button>
        <button type="button" onClick={() => onCreate(newDraft("Example resume", EXAMPLE))}>Try an example</button>
        <label className="button">
          Open a JSON Resume file
          <input type="file" className="sr-only" accept=".json,application/json" onChange={e => {
            const file = e.target.files?.[0]
            e.target.value = ""
            if (file) void run(async () => fromJsonResume(JSON.parse(await file.text())), named)
          }} />
        </label>
      </div>

      {drafts.length ? (
        <section className="saved">
          <h2>Your resumes</h2>
          <ul>{drafts.map(d => <li key={d.id}><button type="button" onClick={() => onOpen(d.id)}>{d.title || "Untitled"}</button></li>)}</ul>
        </section>
      ) : null}
      <p className="muted foot">Free and open source. Your resume stays in this browser: there's no account and nothing is uploaded.</p>
    </main>
  )
}
