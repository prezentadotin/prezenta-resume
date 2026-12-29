import { type Resume, newId, prettyLink, resumeSchema } from "./model"

// Reads and writes JSON Resume (https://jsonresume.org/schema). Prezenta sends the same format
// with three additions: `period` (dates as the person wrote them), `keywords` on work entries,
// and `sections` for anything the standard has no place for.

type Obj = Record<string, unknown>
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {})
const objs = (v: unknown): Obj[] => (Array.isArray(v) ? v.map(obj) : [])
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "")
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.map(str).filter(Boolean) : [])
const join = (sep: string, ...parts: string[]) => parts.filter(Boolean).join(sep)

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

/** "2022-03" or "2022-03-01" becomes "Mar 2022"; anything else is left alone. */
export function readDate(v: unknown): string {
  const s = str(v)
  const m = /^(\d{4})-(\d{2})(-\d{2})?$/.exec(s)
  const month = m && MONTHS[Number(m[2]) - 1]
  return m && month ? `${month} ${m[1]}` : s
}

function readRange(o: Obj, openEnded: boolean): string {
  const period = str(o.period)
  if (period) return period
  const start = readDate(o.startDate), end = readDate(o.endDate)
  if (start && !end) return openEnded ? `${start} – Present` : start
  return join(" – ", start, end)
}

export function fromJsonResume(input: unknown): Resume {
  const j = obj(input), b = obj(j.basics), loc = obj(b.location)
  if (!j.basics && !j.work && !j.skills) throw new Error("This file isn't a JSON Resume file.")

  const extras: { title: string; items: string[] }[] = [
    { title: "Publications", items: objs(j.publications).map(p => join(", ", str(p.name), str(p.publisher), readDate(p.releaseDate))) },
    { title: "Awards", items: objs(j.awards).map(a => join(", ", str(a.title), str(a.awarder), readDate(a.date))) },
    { title: "Volunteering", items: objs(j.volunteer).map(v => join(", ", str(v.position), str(v.organization), readRange(v, true))) },
    { title: "Languages", items: objs(j.languages).map(l => join(" – ", str(l.language), str(l.fluency))) },
    ...objs(j.sections).map(s => ({ title: str(s.title), items: strs(s.items) })),
  ]

  return resumeSchema.parse({
    name: str(b.name), headline: str(b.label), email: str(b.email), phone: str(b.phone),
    location: str(b.location) || join(", ", str(loc.city), str(loc.region), str(loc.countryCode)),
    links: [str(b.url), ...objs(b.profiles).map(p => str(p.url))].filter(Boolean).map(prettyLink),
    summary: str(b.summary),
    work: objs(j.work).map(w => ({
      id: newId(), role: str(w.position), company: str(w.name) || str(w.company), location: str(w.location),
      dates: readRange(w, true),
      bullets: [str(w.summary), ...strs(w.highlights)].filter(Boolean), tags: strs(w.keywords),
    })),
    projects: objs(j.projects).map(p => ({
      id: newId(), name: str(p.name), dates: readRange(p, false), link: prettyLink(str(p.url)),
      description: str(p.description), bullets: strs(p.highlights), tags: strs(p.keywords),
    })),
    skills: objs(j.skills).map(s => {
      const items = strs(s.keywords)
      // Some files list each skill as its own group with no keywords
      return { id: newId(), name: items.length ? str(s.name) : "", items: items.length ? items : [str(s.name)] }
    }),
    education: objs(j.education).map(e => ({
      id: newId(), degree: join(", ", str(e.studyType), str(e.area)), school: str(e.institution),
      dates: readRange(e, false), score: str(e.score),
    })),
    certifications: objs(j.certificates).map(c => ({
      id: newId(), name: str(c.name), issuer: str(c.issuer), date: readDate(c.date),
    })),
    extras: extras.map(x => ({ id: newId(), title: x.title, items: x.items.filter(Boolean) })).filter(x => x.title && x.items.length),
  })
}

/** Turns "Mar 2022" or "2022" into the dates JSON Resume expects. */
function isoDate(s: string): string | undefined {
  const year = /\b(19|20)\d{2}\b/.exec(s)?.[0]
  if (!year) return undefined
  const month = MONTHS.findIndex(m => new RegExp(`\\b${m}`, "i").test(s))
  return month >= 0 ? `${year}-${String(month + 1).padStart(2, "0")}` : year
}

function writeRange(dates: string) {
  const [start = "", end = ""] = dates.split(/\s*(?:–|—|\bto\b|\s-\s|(?<=\d)-(?=\d{4}))\s*/)
  return { period: dates || undefined, startDate: isoDate(start), endDate: isoDate(end) }
}

export function toJsonResume(r: Resume) {
  return {
    $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    basics: {
      name: r.name, label: r.headline, email: r.email || undefined, phone: r.phone || undefined,
      summary: r.summary, location: r.location ? { city: r.location } : undefined,
      profiles: r.links.map(l => ({ network: l.split("/")[0], url: /^https?:/i.test(l) ? l : `https://${l}` })),
    },
    work: r.work.map(w => ({
      name: w.company, position: w.role, location: w.location || undefined, ...writeRange(w.dates),
      highlights: w.bullets, keywords: w.tags,
    })),
    projects: r.projects.map(p => ({
      name: p.name, description: p.description, url: p.link ? (/^https?:/i.test(p.link) ? p.link : `https://${p.link}`) : undefined,
      ...writeRange(p.dates), highlights: p.bullets, keywords: p.tags,
    })),
    skills: r.skills.map(s => ({ name: s.name, keywords: s.items })),
    education: r.education.map(e => ({ institution: e.school, studyType: e.degree, score: e.score || undefined, ...writeRange(e.dates) })),
    certificates: r.certifications.map(c => ({ name: c.name, issuer: c.issuer, date: isoDate(c.date) ?? c.date })),
    sections: r.extras.map(x => ({ title: x.title, items: x.items })),
  }
}
