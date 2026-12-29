import { describe, expect, test } from "vitest"
import { EXAMPLE } from "../src/example"
import { fromJsonResume, toJsonResume } from "../src/jsonresume"
import { emptyResume, newDraft, printable, safeHref, unprintable } from "../src/model"
import { parseUsername } from "../src/prezenta"
import { decodeShare, encodeShare } from "../src/share"
import { addSkill, findKeywords, resumeText, tailorResume } from "../src/tailor"

const strip = (v: unknown) => JSON.parse(JSON.stringify(v, (k, x) => (k === "id" ? undefined : x)))

describe("JSON Resume", () => {
  test("a resume survives export and import", () => {
    expect(strip(fromJsonResume(toJsonResume(EXAMPLE)))).toEqual(strip(EXAMPLE))
  })
  test("writes standard dates", () => {
    const j = toJsonResume(EXAMPLE)
    expect(j.work[0]).toMatchObject({ startDate: "2022-03", endDate: undefined })
    expect(j.work[1]).toMatchObject({ startDate: "2020-06", endDate: "2022-02" })
    expect(j.education[0]).toMatchObject({ startDate: "2016", endDate: "2020" })
  })
  test("reads a file made by another tool", () => {
    const r = fromJsonResume({
      basics: { name: "Jo", location: { city: "Pune", countryCode: "IN" }, profiles: [{ network: "GitHub", url: "https://github.com/jo" }] },
      work: [{ name: "Acme", position: "Engineer", startDate: "2021-04-01", summary: "Led a team", highlights: ["Shipped it"] }],
      skills: [{ name: "Python" }, { name: "Web", keywords: ["HTML", "CSS"] }],
      languages: [{ language: "Tamil", fluency: "Native" }],
    })
    expect(r).toMatchObject({ location: "Pune, IN", links: ["github.com/jo"] })
    expect(r.work[0]).toMatchObject({ dates: "Apr 2021 – Present", bullets: ["Led a team", "Shipped it"] })
    expect(r.skills.map(s => s.items)).toEqual([["Python"], ["HTML", "CSS"]])
    expect(r.extras[0]).toMatchObject({ title: "Languages", items: ["Tamil – Native"] })
  })
  test("rejects unrelated files", () => {
    for (const bad of [{}, [], null, "x", { foo: 1 }]) expect(() => fromJsonResume(bad)).toThrow()
  })
})

describe("share links", () => {
  const draft = {
    ...newDraft("Acme – backup option", { ...EXAMPLE, projects: EXAMPLE.projects.map((p, i) => ({ ...p, hidden: i === 1 })) }),
    job: "Secret job description",
  }
  test("carry the visible resume and nothing private", async () => {
    const back = await decodeShare(await encodeShare(draft, true))
    expect(back.resume.name).toBe("Alex Kumar")
    expect(back.resume.projects).toHaveLength(1)
    expect(JSON.stringify(back)).not.toMatch(/Secret|backup option|Internal Developer Portal/)
  })
  test("can leave out email and phone", async () => {
    const back = await decodeShare(await encodeShare(draft, false))
    expect(back.resume).toMatchObject({ email: "", phone: "" })
  })
  test("a typical resume stays under 2,500 characters", async () => {
    expect((await encodeShare(draft, true)).length).toBeLessThan(2500)
  })
  test("reject damaged and oversized links", async () => {
    await expect(decodeShare("#r=not-a-resume")).rejects.toThrow()
    const huge = await encodeShare(newDraft("x", { ...EXAMPLE, extras: Array.from({ length: 100 }, (_, i) => ({ id: `x${i}`, title: "x", items: Array(100).fill("a".repeat(100)) })) }), true)
    await expect(decodeShare(huge)).rejects.toThrow("Too large")
  })
})

describe("tailoring", () => {
  const job = "We need an SRE with K8s, Go and Prometheus. You will write Go services, run Prometheus, use Kafka and go on call. Problem solving is a must."
  const kw = findKeywords(job, EXAMPLE)
  const get = (t: string) => kw.find(k => k.term === t)

  test("finds skills, including aliases and the person's own terms", () => {
    expect(get("Kubernetes")).toMatchObject({ count: 1, inResume: true })
    expect(get("Prometheus")).toMatchObject({ count: 2, inResume: true })
    expect(get("Kafka")).toMatchObject({ inResume: false })
  })
  test("'Go' the language is not 'go' the verb", () => expect(get("Go")?.count).toBe(2))
  test("does not find Java in JavaScript, or C in C++", () => {
    const k = findKeywords("JavaScript and C++", emptyResume()).map(x => x.term)
    expect(k.sort()).toEqual(["C++", "JavaScript"])
  })
  test("hidden entries do not count as being in the resume", () => {
    const r = { ...emptyResume(), projects: [{ ...EXAMPLE.projects[1], hidden: true }] }
    expect(findKeywords("React", r)[0].inResume).toBe(false)
  })
  test("reorders without adding, losing or rewording anything, and keeps jobs in date order", () => {
    const { resume, changes } = tailorResume(EXAMPLE, kw)
    const words = (s: string) => s.split(/\s+/).sort()
    expect(words(resumeText(resume))).toEqual(words(resumeText(EXAMPLE)))
    expect(resume.work.map(w => w.id)).toEqual(["w1", "w2"])
    expect(resume.skills.find(s => s.name === "Languages")!.items[0]).toBe("Go")
    expect(changes.length).toBeGreaterThan(0)
  })
  test("an unrelated job changes nothing", () => {
    const { resume, changes } = tailorResume(EXAMPLE, findKeywords("Bake bread daily", EXAMPLE))
    expect(resume).toEqual(EXAMPLE)
    expect(changes).toEqual([])
  })
  test("added skills share one group", () => {
    const r = addSkill(addSkill(EXAMPLE, "Kafka"), "Redis")
    expect(r.skills.at(-1)).toMatchObject({ name: "Additional", items: ["Kafka", "Redis"] })
  })
})

describe("safety", () => {
  test("only web, mail and phone links are clickable", () => {
    expect(safeHref("github.com/a")).toBe("https://github.com/a")
    for (const bad of ["javascript:alert(1)", "data:text/html,x", "file:///etc/passwd", ""]) expect(safeHref(bad)).toBeNull()
  })
  test("warns about characters the fonts lack, not ones they have", () => {
    expect(unprintable({ ...EXAMPLE, name: "José Łukasz ₹5 – “ok” →" })).toEqual([])
    expect(unprintable({ ...EXAMPLE, name: "சாம் 🚀" })).toEqual(expect.arrayContaining(["ச", "🚀"]))
  })
  test("blank entries are not printed", () => {
    const r = { ...emptyResume(), work: [{ id: "a", role: "", company: "", location: "", dates: "", bullets: [" "], tags: [] }] }
    expect(printable(r).work).toEqual([])
  })
  test.each([["alex", "alex"], ["@Alex", "alex"], ["https://www.prezenta.in/alex/", "alex"], ["prezenta.in/alex?x=1", "alex"], ["", null], ["a b", null], ["../x", null]])(
    "username %s", (input, out) => expect(parseUsername(input)).toBe(out))
})
