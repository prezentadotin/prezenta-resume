import type { PDFDocumentProxy } from "pdfjs-dist"
import { useEffect, useRef, useState } from "react"
import { type Draft, unprintable } from "./model"
import { readPdfText } from "./pdftext"
import { Notice, Tabs } from "./ui"

export const loadEngine = () => import("./engine")

/** Draws the finished PDF itself, so the preview and the download can't differ. */
export function Preview({ draft, readOnly = false }: { draft: Draft; readOnly?: boolean }) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null)
  const [text, setText] = useState<string[]>([])
  const [failed, setFailed] = useState(false)
  const [view, setView] = useState<"page" | "text">("page")
  const drawn = useRef(false)

  // Only what is printed matters: typing a job description must not redraw the pages
  const { template, accent, pageSize, resume } = draft
  useEffect(() => {
    let stale = false
    const timer = setTimeout(async () => {
      try {
        const engine = await loadEngine()
        const next = await engine.openPdf(await engine.renderPdf({ template, accent, pageSize, resume, id: "", title: "", job: "" }))
        const pages = await readPdfText(next)
        if (stale) return void next.loadingTask.destroy()
        drawn.current = true
        setDoc(next)
        setText(pages)
        setFailed(false)
      } catch (error) {
        console.error("[PREVIEW]", error)
        if (!stale) setFailed(true)
      }
    }, drawn.current ? 300 : 0)
    return () => { stale = true; clearTimeout(timer) }
  }, [template, accent, pageSize, resume])

  // Free the previous PDF once a newer one has replaced it
  useEffect(() => () => void doc?.loadingTask.destroy(), [doc])

  const missing = unprintable(resume)
  return (
    <section className="preview" aria-label="Preview">
      {!readOnly ? (
        <div className="preview-bar">
          <Tabs label="Preview type" value={view} onChange={setView} tabs={[["page", "Page"], ["text", "What a scanner reads"]]} />
          <span className="muted">{doc ? `${doc.numPages} ${doc.numPages === 1 ? "page" : "pages"}` : ""}</span>
        </div>
      ) : null}
      {missing.length ? (
        <Notice tone="warn">These characters won't print, because the resume fonts don't include them: {missing.slice(0, 12).join(" ")}</Notice>
      ) : null}
      {failed ? <Notice tone="error">The preview couldn't be made. Your text is safe. Undo your last change, or reload the page.</Notice> : null}
      {view === "text" && !readOnly ? (
        <div className="scan">
          <p>This text was read back out of your PDF. Resume scanners work from text like this, so check that everything is here and in order.</p>
          <pre>{text.join("\n\n")}</pre>
        </div>
      ) : (
        <>
          {!doc && !failed ? <div className="sheet loading" role="status">Preparing your page…</div> : null}
          {doc ? Array.from({ length: doc.numPages }, (_, i) => <PdfPage key={i} doc={doc} n={i + 1} />) : null}
          {/* The pages are pictures, so give screen readers the text */}
          <div className="sr-only">{text.map((p, i) => <p key={i}>{p}</p>)}</div>
        </>
      )}
    </section>
  )
}

function PdfPage({ doc, n }: { doc: PDFDocumentProxy; n: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let stale = false
    void (async () => {
      try {
        const page = await doc.getPage(n)
        // Drawn off-screen and swapped in whole, so typing doesn't make the page flash
        const viewport = page.getViewport({ scale: 1.5 * Math.min(2, Math.max(1, window.devicePixelRatio)) })
        const buffer = document.createElement("canvas")
        buffer.width = viewport.width
        buffer.height = viewport.height
        await page.render({ canvas: buffer, viewport }).promise
        const canvas = ref.current
        if (stale || !canvas) return
        canvas.width = buffer.width
        canvas.height = buffer.height
        canvas.getContext("2d")!.drawImage(buffer, 0, 0)
      } catch (error) {
        if (!stale) console.error("[PREVIEW_PAGE]", error)
      }
    })()
    return () => { stale = true }
  }, [doc, n])
  return <canvas ref={ref} className="sheet" aria-hidden="true" />
}
