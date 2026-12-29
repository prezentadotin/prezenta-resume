import { type Draft, PAGE_SIZES, TEMPLATE_IDS } from "./model"
import { ACCENTS, TEMPLATES } from "./templates"

const COLOR_NAMES: Record<string, string> = {
  "#2563EB": "Blue", "#0F766E": "Teal", "#7C3AED": "Violet", "#BE123C": "Crimson", "#B45309": "Amber", "#1F2937": "Charcoal",
}

export function Design({ draft, onChange }: { draft: Draft; onChange: (d: Draft) => void }) {
  return (
    <div className="panel">
      <fieldset>
        <legend>Template</legend>
        {TEMPLATE_IDS.map(id => (
          <label key={id} className="option">
            <input type="radio" name="template" checked={draft.template === id} onChange={() => onChange({ ...draft, template: id })} />
            <span><strong>{TEMPLATES[id].name}</strong><span className="muted">{TEMPLATES[id].blurb}</span></span>
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Colour</legend>
        <div className="swatches">
          {ACCENTS.map(c => (
            <label key={c} className="swatch" style={{ background: c }} title={COLOR_NAMES[c]}>
              <input type="radio" name="accent" aria-label={COLOR_NAMES[c]} checked={draft.accent.toUpperCase() === c} onChange={() => onChange({ ...draft, accent: c })} />
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Paper</legend>
        <div className="row">
          {PAGE_SIZES.map(p => (
            <label key={p} className="option small">
              <input type="radio" name="paper" checked={draft.pageSize === p} onChange={() => onChange({ ...draft, pageSize: p })} />
              <span>{p === "A4" ? "A4" : "US Letter"}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
