import { Document, Font, Link, Page, Text, View, pdf } from "@react-pdf/renderer"
import { Fragment, type ReactNode } from "react"
import { type Draft, type Resume, prettyLink, printable, safeHref } from "./model"
import { TEMPLATES, type Template } from "./templates"

export type FontFiles = Record<Template["font"], { regular: string; bold: string }>

export function registerFonts(files: FontFiles) {
  for (const [family, f] of Object.entries(files)) {
    Font.register({ family, fonts: [{ src: f.regular, fontWeight: 400 }, { src: f.bold, fontWeight: 600 }] })
  }
  // Never break a word across lines: a scanner would read "Kuber-" and "netes"
  Font.registerHyphenationCallback(word => [word])
}

const INK = "#16181D"
const MUTED = "#4B5563"

function Heading({ t, accent, children }: { t: Template; accent: string; children: string }) {
  const label = t.headingCase === "upper" ? children.toUpperCase() : children
  const size = t.fontSize + (t.headingCase === "upper" ? 0.5 : 2)
  return (
    <View
      style={{
        marginTop: t.gap,
        marginBottom: t.gap * 0.4,
        ...(t.heading === "rule" && { borderBottom: `0.75pt solid ${accent}`, paddingBottom: 2 }),
        ...(t.heading === "bar" && { borderLeft: `3pt solid ${accent}`, paddingLeft: 7 }),
      }}
    >
      <Text style={{ fontSize: size, fontWeight: 600, lineHeight: 1.25, color: t.heading === "plain" ? INK : accent }}>
        {label}
      </Text>
    </View>
  )
}

/** Longer than this and a paragraph may be split across pages rather than kept whole. */
const LONG = 700

/** Prints blocks in order. The heading is glued to the first block, so it can never be left
 *  alone at the foot of a page. Blocks after the first are free to flow. */
function Section({ t, accent, title, blocks }: { t: Template; accent: string; title: string; blocks: ReactNode[] }) {
  const [first, ...rest] = blocks
  return (
    <>
      <View wrap={false}><Heading t={t} accent={accent}>{title}</Heading>{first}</View>
      {rest}
    </>
  )
}

/** Splits text on line breaks; a very long opening paragraph is kept out of the glued block. */
function paragraphs(text: string): ReactNode[] {
  const parts = text.split(/\n+/).map(s => s.trim()).filter(Boolean).map((s, i) => <Text key={`p${i}`}>{s}</Text>)
  return text.length > LONG ? [<View key="lead" style={{ height: 0 }} />, ...parts] : parts
}

const bullets = (t: Template, items: string[]) => items.map((b, i) => (
  <View key={i} style={{ flexDirection: "row", marginTop: 1.5 }} wrap={false}>
    <Text style={{ width: 11 }}>{t.bullet}</Text>
    <Text style={{ flex: 1 }}>{b}</Text>
  </View>
))

const tagLine = (tags: string[]) =>
  tags.length ? <Text key="tags" style={{ marginTop: 2, color: MUTED }}>{tags.join(", ")}</Text> : null

/** Bold title on the left, dates on the right, detail underneath. The first line of detail stays
 *  with the title; the rest may flow onto the next page. */
function entry({ t, id, first, title, dates, sub, lines = [] }: {
  t: Template; id: string; first: boolean; title: string; dates: string; sub?: ReactNode; lines?: ReactNode[]
}): ReactNode[] {
  const [lead, ...rest] = lines.filter(Boolean)
  return [
    <View key={id} wrap={false} style={{ marginTop: first ? 0 : t.gap * 0.6 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
        <Text style={{ fontWeight: 600, flex: 1 }}>{title}</Text>
        {dates ? <Text style={{ color: MUTED }}>{dates}</Text> : null}
      </View>
      {sub}
      {lead}
    </View>,
    ...rest.map((line, i) => <Fragment key={`${id}-${i}`}>{line}</Fragment>),
  ]
}

function Header({ r, t, accent }: { r: Resume; t: Template; accent: string }) {
  const band = t.header === "band"
  const align = t.header === "center" ? "center" : "left"
  const color = band ? "#FFFFFF" : MUTED
  const contact: { label: string; href: string | null }[] = [
    { label: r.location.trim(), href: null },
    { label: r.phone.trim(), href: r.phone.trim() ? `tel:${r.phone.replace(/[^\d+]/g, "")}` : null },
    { label: r.email.trim(), href: r.email.trim() ? safeHref(`mailto:${r.email.trim()}`) : null },
    ...r.links.map(l => ({ label: prettyLink(l), href: safeHref(l) })),
  ].filter(c => c.label)

  return (
    <View
      style={band ? {
        backgroundColor: accent, marginTop: -t.margin, marginHorizontal: -t.margin,
        paddingHorizontal: t.margin, paddingTop: t.margin * 0.75, paddingBottom: t.margin * 0.5,
      } : {}}
    >
      <Text style={{ fontSize: t.nameSize, fontWeight: 600, lineHeight: 1.2, textAlign: align, color: band ? "#FFFFFF" : INK }}>
        {r.name || "Your name"}
      </Text>
      {r.headline ? (
        <Text style={{ fontSize: t.fontSize + 1.5, marginTop: 2, textAlign: align, color: band ? "#FFFFFF" : accent }}>{r.headline}</Text>
      ) : null}
      {contact.length ? (
        <View style={{ marginTop: 5, flexDirection: "row", flexWrap: "wrap", columnGap: 12, justifyContent: align === "center" ? "center" : "flex-start" }}>
          {contact.map((c, i) => c.href
            ? <Link key={i} src={c.href} style={{ color, textDecoration: "none" }}>{c.label}</Link>
            : <Text key={i} style={{ color }}>{c.label}</Text>)}
        </View>
      ) : null}
    </View>
  )
}

export function ResumePdf({ draft }: { draft: Draft }) {
  const r = printable(draft.resume)
  const t = TEMPLATES[draft.template]
  const s = { t, accent: draft.accent }

  const muted = (text: string) => <Text style={{ color: MUTED }}>{text}</Text>

  const skills = r.skills.length ? (
    <Section key="skills" {...s} title="Skills" blocks={r.skills.map(g => (
      <Text key={g.id} style={{ marginBottom: 1.5 }}>
        {g.name ? <Text style={{ fontWeight: 600 }}>{g.name}: </Text> : null}{g.items.join(", ")}
      </Text>
    ))} />
  ) : null

  const work = r.work.length ? (
    <Section key="work" {...s} title="Experience" blocks={r.work.flatMap((w, i) => entry({
      t, id: w.id, first: !i, title: w.role || w.company, dates: w.dates,
      sub: w.role && (w.company || w.location) ? muted([w.company, w.location].filter(Boolean).join(", ")) : null,
      lines: [...bullets(t, w.bullets), tagLine(w.tags)],
    }))} />
  ) : null

  return (
    <Document title={`${r.name || "Resume"} – Resume`} author={r.name} language="en" creator="Prezenta Resume" producer="Prezenta Resume">
      <Page
        size={draft.pageSize}
        style={{ fontFamily: t.font, fontSize: t.fontSize, lineHeight: t.lineHeight, color: INK, padding: t.margin }}
      >
        <Header r={r} t={t} accent={draft.accent} />
        {r.summary.trim() ? <Section {...s} title="Summary" blocks={paragraphs(r.summary)} /> : null}
        {t.skillsFirst ? [skills, work] : [work, skills]}
        {r.projects.length ? (
          <Section {...s} title="Projects" blocks={r.projects.flatMap((p, i) => {
            const href = safeHref(p.link)
            return entry({
              t, id: p.id, first: !i, title: p.name, dates: p.dates,
              sub: href ? <Link src={href} style={{ color: draft.accent, textDecoration: "none" }}>{prettyLink(p.link)}</Link> : null,
              lines: [...paragraphs(p.description), ...bullets(t, p.bullets), tagLine(p.tags)],
            })
          })} />
        ) : null}
        {r.education.length ? (
          <Section {...s} title="Education" blocks={r.education.flatMap((e, i) => entry({
            t, id: e.id, first: !i, title: e.degree || e.school, dates: e.dates,
            sub: (e.degree && e.school) || e.score ? muted([e.degree ? e.school : "", e.score].filter(Boolean).join(", ")) : null,
          }))} />
        ) : null}
        {r.certifications.length ? (
          <Section {...s} title="Certifications" blocks={r.certifications.map(c => (
            <View key={c.id} wrap={false} style={{ flexDirection: "row", justifyContent: "space-between", gap: 12, marginBottom: 2 }}>
              <Text style={{ flex: 1 }}>
                <Text style={{ fontWeight: 600 }}>{c.name}</Text>{c.issuer ? `, ${c.issuer}` : ""}
              </Text>
              {c.date ? muted(c.date) : null}
            </View>
          ))} />
        ) : null}
        {r.extras.map(x => <Section key={x.id} {...s} title={x.title} blocks={bullets(t, x.items)} />)}
      </Page>
    </Document>
  )
}

export const renderPdf = (draft: Draft): Promise<Blob> => pdf(<ResumePdf draft={draft} />).toBlob()
