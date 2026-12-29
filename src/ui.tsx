import { type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes, useId, useState } from "react"

export function Field({ label, hint, ...props }: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-describedby={hint ? `${id}-h` : undefined} {...props} />
      {hint ? <small id={`${id}-h`}>{hint}</small> : null}
    </div>
  )
}

export function Area({ label, hint, ...props }: { label: string; hint?: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <div className="field wide">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} aria-describedby={hint ? `${id}-h` : undefined} {...props} />
      {hint ? <small id={`${id}-h`}>{hint}</small> : null}
    </div>
  )
}

const split = (s: string) => s.split(",").map(x => x.trim()).filter(Boolean)

/** A comma-separated list. Keeps what was typed (a trailing comma, say) until the list itself
 *  is changed from outside. */
export function ListField({ value, onChange, ...props }: { label: string; hint?: string; value: string[]; onChange: (v: string[]) => void }) {
  const [typed, setTyped] = useState(value.join(", "))
  const shown = split(typed).join("\n") === value.join("\n") ? typed : value.join(", ")
  return <Field {...props} value={shown} onChange={e => { setTyped(e.target.value); onChange(split(e.target.value)) }} />
}

export function Tabs<T extends string>({ label, tabs, value, onChange }: { label: string; tabs: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {tabs.map(([id, name]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{name}</button>
      ))}
    </div>
  )
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "error"; children: ReactNode }) {
  return <div className={`notice ${tone}`} role={tone === "error" ? "alert" : "status"}>{children}</div>
}
