import type { TemplateId } from "./model"

// A template is a set of choices, not a separate layout. All of them print one column, in one
// reading order, with standard section names: that is what keeps them readable to scanners.
// To add one, add an entry here and its id to TEMPLATE_IDS; the tests then check it too.

export interface Template {
  name: string
  blurb: string
  font: "Inter" | "Source Serif 4" | "IBM Plex Sans"
  fontSize: number
  lineHeight: number
  margin: number
  nameSize: number
  /** Space above each section, in points */
  gap: number
  header: "left" | "center" | "band"
  heading: "rule" | "accent" | "plain" | "bar"
  headingCase: "upper" | "title"
  /** Skills before experience suits project-heavy or early-career resumes */
  skillsFirst: boolean
  bullet: string
}

export const TEMPLATES: Record<TemplateId, Template> = {
  modern: {
    name: "Modern", blurb: "Clean sans with an accent colour. Skills near the top.",
    font: "Inter", fontSize: 9.5, lineHeight: 1.45, margin: 44, nameSize: 23, gap: 14,
    header: "left", heading: "accent", headingCase: "title", skillsFirst: true, bullet: "•",
  },
  classic: {
    name: "Classic", blurb: "Centred serif. Suits law, medicine, teaching and finance.",
    font: "Source Serif 4", fontSize: 10.5, lineHeight: 1.38, margin: 52, nameSize: 24, gap: 13,
    header: "center", heading: "rule", headingCase: "upper", skillsFirst: false, bullet: "•",
  },
  compact: {
    name: "Compact", blurb: "Tight spacing, for fitting a long career on fewer pages.",
    font: "IBM Plex Sans", fontSize: 9, lineHeight: 1.3, margin: 34, nameSize: 18, gap: 9,
    header: "left", heading: "rule", headingCase: "title", skillsFirst: true, bullet: "–",
  },
  statement: {
    name: "Statement", blurb: "A coloured name band and roomy text. Stands out in a pile.",
    font: "IBM Plex Sans", fontSize: 10, lineHeight: 1.4, margin: 46, nameSize: 27, gap: 14,
    header: "band", heading: "bar", headingCase: "title", skillsFirst: false, bullet: "•",
  },
}

export const ACCENTS = ["#2563EB", "#0F766E", "#7C3AED", "#BE123C", "#B45309", "#1F2937"]
