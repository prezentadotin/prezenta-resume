import type { ReactNode } from "react"
import { type Resume, newId } from "./model"
import { Area, Field, ListField } from "./ui"

type ListKey = "work" | "projects" | "skills" | "education" | "certifications" | "extras"
type Item<K extends ListKey> = Resume[K][number]

interface Props {
  resume: Resume
  onChange: (r: Resume) => void
  /** Called with the resume as it was, so the removal can be undone */
  onRemove: (before: Resume, what: string) => void
}

const toLines = (s: string) => s.split("\n")

export function Editor({ resume: r, onChange, onRemove }: Props) {
  const set = (patch: Partial<Resume>) => onChange({ ...r, ...patch })
  const list = { resume: r, onChange, onRemove }

  return (
    <div className="editor">
      <details open>
        <summary>About you</summary>
        <div className="grid">
          <Field label="Full name" autoComplete="name" value={r.name} onChange={e => set({ name: e.target.value })} />
          <Field label="Job title" placeholder="Senior DevOps Engineer" value={r.headline} onChange={e => set({ headline: e.target.value })} />
          <Field label="Email" type="email" autoComplete="email" value={r.email} onChange={e => set({ email: e.target.value })} />
          <Field label="Phone" type="tel" autoComplete="tel" value={r.phone} onChange={e => set({ phone: e.target.value })} />
          <Field label="Location" placeholder="Chennai, India" value={r.location} onChange={e => set({ location: e.target.value })} />
          <ListField label="Links" hint="Separate with commas" value={r.links} onChange={links => set({ links })} />
          <Area label="Summary" rows={4} hint="Two or three sentences: what you do, for how long, and what you're best at." value={r.summary} onChange={e => set({ summary: e.target.value })} />
        </div>
      </details>

      <ListSection {...list} k="work" title="Experience" one="job" blank={{ role: "", company: "", location: "", dates: "", bullets: [], tags: [] }}
        name={w => [w.role, w.company].filter(Boolean).join(", ")}
        fields={(w, up) => <>
          <Field label="Job title" value={w.role} onChange={e => up({ role: e.target.value })} />
          <Field label="Company" value={w.company} onChange={e => up({ company: e.target.value })} />
          <Field label="Dates" placeholder="Mar 2022 – Present" value={w.dates} onChange={e => up({ dates: e.target.value })} />
          <Field label="Location" value={w.location} onChange={e => up({ location: e.target.value })} />
          <Area label="What you achieved" rows={5} hint="One point per line. Lead with the result, and use a number if you have one." value={w.bullets.join("\n")} onChange={e => up({ bullets: toLines(e.target.value) })} />
          <ListField label="Tools and skills used" hint="Separate with commas" value={w.tags} onChange={tags => up({ tags })} />
        </>} />

      <ListSection {...list} k="skills" title="Skills" one="skill group" blank={{ name: "", items: [] }}
        name={g => g.name || g.items.slice(0, 3).join(", ")}
        fields={(g, up) => <>
          <Field label="Group name" placeholder="Languages" value={g.name} onChange={e => up({ name: e.target.value })} />
          <ListField label="Skills" hint="Separate with commas" value={g.items} onChange={items => up({ items })} />
        </>} />

      <ListSection {...list} k="projects" title="Projects" one="project" blank={{ name: "", dates: "", link: "", description: "", bullets: [], tags: [] }}
        name={p => p.name}
        fields={(p, up) => <>
          <Field label="Name" value={p.name} onChange={e => up({ name: e.target.value })} />
          <Field label="Dates" value={p.dates} onChange={e => up({ dates: e.target.value })} />
          <Field label="Link" value={p.link} onChange={e => up({ link: e.target.value })} />
          <ListField label="Tools and skills used" hint="Separate with commas" value={p.tags} onChange={tags => up({ tags })} />
          <Area label="Description" rows={3} value={p.description} onChange={e => up({ description: e.target.value })} />
          <Area label="Points" rows={3} hint="Optional. One per line." value={p.bullets.join("\n")} onChange={e => up({ bullets: toLines(e.target.value) })} />
        </>} />

      <ListSection {...list} k="education" title="Education" one="qualification" blank={{ degree: "", school: "", dates: "", score: "" }}
        name={e => [e.degree, e.school].filter(Boolean).join(", ")}
        fields={(x, up) => <>
          <Field label="Degree" value={x.degree} onChange={e => up({ degree: e.target.value })} />
          <Field label="School" value={x.school} onChange={e => up({ school: e.target.value })} />
          <Field label="Dates" value={x.dates} onChange={e => up({ dates: e.target.value })} />
          <Field label="Score" placeholder="8.4 CGPA" value={x.score} onChange={e => up({ score: e.target.value })} />
        </>} />

      <ListSection {...list} k="certifications" title="Certifications" one="certification" blank={{ name: "", issuer: "", date: "" }}
        name={c => c.name}
        fields={(c, up) => <>
          <Field label="Name" value={c.name} onChange={e => up({ name: e.target.value })} />
          <Field label="Issuer" value={c.issuer} onChange={e => up({ issuer: e.target.value })} />
          <Field label="Date" value={c.date} onChange={e => up({ date: e.target.value })} />
        </>} />

      <ListSection {...list} k="extras" title="Other sections" one="section" blank={{ title: "", items: [] }}
        name={x => x.title}
        fields={(x, up) => <>
          <Field label="Section title" placeholder="Languages, Awards, Publications" value={x.title} onChange={e => up({ title: e.target.value })} />
          <Area label="Entries" rows={4} hint="One per line" value={x.items.join("\n")} onChange={e => up({ items: toLines(e.target.value) })} />
        </>} />
    </div>
  )
}

interface ListProps<K extends ListKey> extends Props {
  k: K
  title: string
  one: string
  blank: Omit<Item<K>, "id" | "hidden">
  name: (item: Item<K>) => string
  fields: (item: Item<K>, update: (patch: Partial<Item<K>>) => void) => ReactNode
}

function ListSection<K extends ListKey>({ resume, onChange, onRemove, k, title, one, blank, name, fields }: ListProps<K>) {
  const items = resume[k] as Item<K>[]
  const put = (next: Item<K>[]) => onChange({ ...resume, [k]: next })
  const move = (from: number, to: number) => {
    const next = [...items]
    next.splice(to, 0, ...next.splice(from, 1))
    put(next)
  }

  return (
    <details open={items.length > 0}>
      <summary>{title}{items.length ? <span className="count">{items.length}</span> : null}</summary>
      {items.map((item, i) => {
        const label = name(item) || `New ${one}`
        return (
          <details key={item.id} className={item.hidden ? "item is-hidden" : "item"} open={!name(item)}>
            <summary><span className="item-name">{label}</span>{item.hidden ? <span className="count">Hidden</span> : null}</summary>
            <div className="grid">{fields(item, patch => put(items.map(x => (x.id === item.id ? { ...x, ...patch } : x))))}</div>
            <div className="item-actions">
              <button type="button" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move ${label} up`}>Move up</button>
              <button type="button" disabled={i === items.length - 1} onClick={() => move(i, i + 1)} aria-label={`Move ${label} down`}>Move down</button>
              <button type="button" onClick={() => put(items.map(x => (x.id === item.id ? { ...x, hidden: !x.hidden } : x)))} aria-label={`${item.hidden ? "Show" : "Hide"} ${label}`}>
                {item.hidden ? "Show on resume" : "Hide from resume"}
              </button>
              <button type="button" className="danger" onClick={() => { onRemove(resume, label); put(items.filter(x => x.id !== item.id)) }} aria-label={`Remove ${label}`}>Remove</button>
            </div>
          </details>
        )
      })}
      <button type="button" className="add" onClick={() => put([...items, { ...blank, id: newId() } as Item<K>])}>Add {one}</button>
    </details>
  )
}
