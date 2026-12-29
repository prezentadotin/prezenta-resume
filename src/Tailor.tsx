import { useDeferredValue, useMemo, useState } from "react"
import type { Draft } from "./model"
import { type Tailored, addSkill, findKeywords, tailorResume } from "./tailor"
import { Area, Notice } from "./ui"

export function Tailor({ draft, onChange, onTailored }: {
  draft: Draft
  onChange: (d: Draft) => void
  onTailored: (t: Tailored) => void
}) {
  const job = useDeferredValue(draft.job)
  const keywords = useMemo(() => findKeywords(job, draft.resume), [job, draft.resume])
  const [nothingToMove, setNothingToMove] = useState(false)
  const have = keywords.filter(k => k.inResume)
  const missing = keywords.filter(k => !k.inResume)

  function tailor() {
    const result = tailorResume(draft.resume, keywords)
    setNothingToMove(!result.changes.length)
    if (result.changes.length) onTailored(result)
  }

  return (
    <div className="panel">
      <Area label="Job description" rows={9} maxLength={30_000} placeholder="Paste the whole job advert here" value={draft.job}
        hint="It stays in this browser and is never part of a share link."
        onChange={e => { setNothingToMove(false); onChange({ ...draft, job: e.target.value }) }} />

      {job.trim() && !keywords.length ? <Notice>No known skills found in this text. Paste the part that lists the requirements.</Notice> : null}

      {keywords.length ? (
        <>
          <h3>{have.length} of {keywords.length} skills are in your resume</h3>
          {have.length ? <ul className="chips">{have.map(k => <li key={k.term} className="chip have">{k.term}</li>)}</ul> : null}
          {missing.length ? (
            <>
              <h3>Not in your resume</h3>
              <p className="muted">Add only the ones you really have: interviewers will ask about them.</p>
              <ul className="chips">
                {missing.map(k => (
                  <li key={k.term}>
                    <button type="button" className="chip" onClick={() => onChange({ ...draft, resume: addSkill(draft.resume, k.term) })} aria-label={`Add ${k.term} to your skills`}>+ {k.term}</button>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <button type="button" className="primary" onClick={tailor}>Make a tailored copy</button>
          <p className="muted">Moves your matching skills, points and projects to the top, in a new copy. It doesn't rewrite or invent anything, and this version stays as it is.</p>
          {nothingToMove ? <Notice>Your best matches are already first, so there was nothing to move.</Notice> : null}
        </>
      ) : null}
    </div>
  )
}
