import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs"
import { beforeAll, describe, expect, test } from "vitest"
import { EXAMPLE } from "../src/example"
import { TEMPLATE_IDS, type Resume, type TemplateId, newDraft } from "../src/model"
import { renderPdf } from "../src/pdf"
import { readPdfText } from "../src/pdftext"
import { loadTestFonts } from "./fonts"

beforeAll(loadTestFonts)

async function pages(resume: Resume, template: TemplateId) {
  const blob = await renderPdf({ ...newDraft("t", resume), template })
  const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()), verbosity: 0 }).promise
  return readPdfText(doc)
}

describe.each(TEMPLATE_IDS)("%s template, read back the way a scanner does", template => {
  test("keeps every piece of text, whole", async () => {
    const text = (await pages(EXAMPLE, template)).join("\n").replace(/\s+/g, " ")
    const r = EXAMPLE
    for (const s of [
      r.name, r.headline, r.email, r.phone, ...r.links, r.summary,
      ...r.work.flatMap(w => [w.role, w.company, w.dates, ...w.bullets, w.tags.join(", ")]),
      ...r.projects.flatMap(p => [p.name, p.description, p.tags.join(", ")]),
      ...r.skills.map(s => `${s.name}: ${s.items.join(", ")}`),
      ...r.education.flatMap(e => [e.degree, e.school, e.dates]),
      ...r.certifications.flatMap(c => [c.name, c.issuer]),
    ]) expect(text).toContain(s)
  })

  test("uses standard section names, each on its own line, with content under the right one", async () => {
    const lines = (await pages(EXAMPLE, template)).join("\n").split("\n").map(l => l.trim())
    const at = (s: string) => lines.findIndex(l => l.toLowerCase() === s.toLowerCase())
    for (const h of ["Summary", "Skills", "Experience", "Projects", "Education", "Certifications"]) expect(at(h), h).toBeGreaterThan(-1)
    const role = lines.findIndex(l => l.startsWith("DevOps Engineer"))
    expect(role).toBeGreaterThan(at("Experience"))
    expect(role).toBeLessThan(at("Projects"))
    expect(at("Projects")).toBeLessThan(at("Education"))
  })

  test("never strands a heading or a job title at the foot of a page", async () => {
    // Shift the content down a line at a time, so page breaks fall in many different places
    const headings = /^(summary|skills|experience|projects|education|certifications)$/i
    const runs = Array.from({ length: 24 }, (_, n) => ({
      ...EXAMPLE,
      work: [{ ...EXAMPLE.work[0], bullets: Array.from({ length: n + 6 }, (_, i) => `Did useful thing number ${i}`) }, ...EXAMPLE.work.slice(1)],
    }))
    for (const resume of runs) {
      const all = await pages(resume, template)
      for (const page of all.slice(0, -1)) {
        const last = page.trim().split("\n").at(-1)!.trim()
        expect(last).not.toMatch(headings)
        expect(last).not.toMatch(/^(DevOps Engineer|StartupXYZ|Zero-Downtime|Internal Developer|B\.E\.)/)
      }
    }
  })
})

test("long unbroken text and a very long resume still render", async () => {
  const big: Resume = {
    ...EXAMPLE, links: Array(8).fill("https://example.com/a/fairly/long/address/for/a/profile"),
    work: Array.from({ length: 25 }, (_, i) => ({ ...EXAMPLE.work[0], id: `w${i}` })),
  }
  for (const t of TEMPLATE_IDS) expect((await pages(big, t)).length).toBeGreaterThan(2)
})

test("a very long summary flows over pages without losing text", async () => {
  const summary = Array.from({ length: 700 }, (_, i) => `word${i}`).join(" ")
  const text = (await pages({ ...EXAMPLE, summary }, "classic")).join(" ")
  for (const i of [0, 350, 699]) expect(text).toContain(`word${i}`)
})

test("an empty resume renders one page", async () => {
  const { emptyResume } = await import("../src/model")
  expect(await pages(emptyResume(), "modern")).toHaveLength(1)
})
