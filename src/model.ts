import { z } from "zod"

// One resume, as edited and stored. Everything that enters the app from outside (files, share
// links, Prezenta, old saved drafts) is parsed with these schemas first.

const text = (max: number) => z.string().max(max).catch("")
const lines = z.array(z.string().max(2000)).max(100).catch([])
const id = z.string().min(1).max(40).catch(() => newId())
const hidden = z.boolean().optional().catch(undefined)

export const workSchema = z.object({
  id, hidden,
  role: text(200), company: text(200), location: text(200), dates: text(100),
  bullets: lines, tags: lines,
})
export const projectSchema = z.object({
  id, hidden,
  name: text(200), dates: text(100), link: text(500), description: text(3000),
  bullets: lines, tags: lines,
})
export const skillGroupSchema = z.object({ id, hidden, name: text(100), items: lines })
export const educationSchema = z.object({
  id, hidden, degree: text(200), school: text(200), dates: text(100), score: text(100),
})
export const certificationSchema = z.object({
  id, hidden, name: text(200), issuer: text(200), date: text(100),
})
export const extraSchema = z.object({ id, hidden, title: text(100), items: lines })

const list = <T extends z.ZodType>(item: T) => z.array(item).max(100).default([])

export const resumeSchema = z.object({
  name: text(200), headline: text(300), email: text(200), phone: text(60), location: text(200),
  links: z.array(z.string().max(500)).max(20).catch([]),
  summary: text(5000),
  work: list(workSchema),
  projects: list(projectSchema),
  skills: list(skillGroupSchema),
  education: list(educationSchema),
  certifications: list(certificationSchema),
  extras: list(extraSchema),
})

export const TEMPLATE_IDS = ["classic", "modern", "compact", "statement"] as const
export const PAGE_SIZES = ["A4", "LETTER"] as const

export const draftSchema = z.object({
  id,
  title: text(200),
  template: z.enum(TEMPLATE_IDS).catch("modern"),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i).catch("#2563EB"),
  pageSize: z.enum(PAGE_SIZES).catch("A4"),
  job: z.string().max(30_000).catch(""),
  resume: resumeSchema,
})

export type Resume = z.infer<typeof resumeSchema>
export type Draft = z.infer<typeof draftSchema>
export type Work = z.infer<typeof workSchema>
export type Project = z.infer<typeof projectSchema>
export type SkillGroup = z.infer<typeof skillGroupSchema>
export type Education = z.infer<typeof educationSchema>
export type Certification = z.infer<typeof certificationSchema>
export type Extra = z.infer<typeof extraSchema>
export type TemplateId = (typeof TEMPLATE_IDS)[number]

export function newId(): string {
  return Math.random().toString(36).slice(2, 10)
}

export function emptyResume(): Resume {
  return resumeSchema.parse({
    name: "", headline: "", email: "", phone: "", location: "", links: [], summary: "",
  })
}

export function newDraft(title: string, resume: Resume): Draft {
  return { id: newId(), title, template: "modern", accent: "#2563EB", pageSize: "A4", job: "", resume }
}

/** The resume as it will be printed: hidden entries, blank lines and empty entries removed. */
export function printable(r: Resume): Resume {
  const keep = (l: string[]) => l.map(s => s.trim()).filter(Boolean)
  const shown = <T extends { hidden?: boolean }>(l: T[]) => l.filter(i => !i.hidden)
  return {
    ...r,
    links: keep(r.links),
    work: shown(r.work).filter(w => w.role || w.company)
      .map(w => ({ ...w, bullets: keep(w.bullets), tags: keep(w.tags) })),
    projects: shown(r.projects).filter(p => p.name)
      .map(p => ({ ...p, bullets: keep(p.bullets), tags: keep(p.tags) })),
    skills: shown(r.skills).map(g => ({ ...g, items: keep(g.items) })).filter(g => g.items.length),
    education: shown(r.education).filter(e => e.degree || e.school),
    certifications: shown(r.certifications).filter(c => c.name),
    extras: shown(r.extras).map(x => ({ ...x, items: keep(x.items) })).filter(x => x.title && x.items.length),
  }
}

/** Only web, mail and phone links may become clickable. Bare domains get https. */
export function safeHref(raw: string): string | null {
  const s = raw.trim()
  if (!s) return null
  const full = /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`
  try {
    const u = new URL(full)
    return ["https:", "http:", "mailto:", "tel:"].includes(u.protocol) ? u.href : null
  } catch { return null }
}

/** linkedin.com/in/alex rather than https://www.linkedin.com/in/alex/ */
export function prettyLink(raw: string): string {
  return raw.trim().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "")
}

/** Characters the bundled fonts cannot draw (they cover Latin, Greek and Cyrillic). */
export function unprintable(r: Resume): string[] {
  const all = JSON.stringify(printable(r))
  const bad = all.match(/[^\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Common}\p{Script=Inherited}]|\p{Extended_Pictographic}/gu) ?? []
  return [...new Set(bad)].filter(c => !"©®™↔".includes(c))
}
