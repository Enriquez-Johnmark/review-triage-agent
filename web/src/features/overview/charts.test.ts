import { describe, expect, it } from "vitest"

import { foldCauses, spikeRuns } from "@/features/overview/charts"

const named = (ids: string[]) => ids.map((id) => ({ id, label: id.toUpperCase() }))

describe("the causes chart", () => {
  it("stacks crash first in red, gives the next eight causes a colour each and folds the rest, with other, into Other causes", () => {
    const causes = named(["a", "b", "crash", "c", "d", "e", "f", "g", "h", "i", "other"])
    const counts = Object.fromEntries(causes.map((cause) => [cause.id, 1]))
    const { shown, folded, rows } = foldCauses([{ week: "2026-11-02", counts }], causes)
    expect(shown.map((cause) => cause.id)).toEqual([
      "crash",
      "a",
      "b",
      "c",
      "d",
      "e",
      "f",
      "g",
      "h",
    ])
    expect(shown[0]).toEqual({ id: "crash", colour: "var(--cause-crash)" })
    expect(folded).toBe(true)
    expect(rows[0]).toMatchObject({ a: 1, "other causes": 2 })
  })

  it("keeps other as its own grey band when nothing is folded", () => {
    const causes = named(["crash", "a", "other"])
    const { shown, folded } = foldCauses(
      [{ week: "2026-11-02", counts: { a: 2, other: 1 } }],
      causes
    )
    expect(folded).toBe(false)
    expect(shown).toEqual([
      { id: "a", colour: "var(--cause-1)" },
      { id: "other", colour: "var(--cause-other)" },
    ])
  })

  it("keeps a cause's colour whichever other causes appear", () => {
    const causes = named(["a", "b", "c", "d"])
    const alone = foldCauses([{ week: "2026-11-02", counts: { c: 1 } }], causes).shown
    const withOthers = foldCauses([{ week: "2026-11-02", counts: { a: 4, c: 1 } }], causes).shown
    expect(alone).toEqual([{ id: "c", colour: "var(--cause-3)" }])
    expect(withOthers.find((cause) => cause.id === "c")?.colour).toBe("var(--cause-3)")
  })
})

describe("the spike warnings on the causes chart", () => {
  const weeks = ["2026-10-26", "2026-11-02", "2026-11-09", "2026-11-16"].map((week) => ({
    week,
    counts: {},
  }))
  const spike = (cause: string, week: string) => ({ cause, week, count: 6, previousAverage: 1 })

  it("joins a cause's spikes in consecutive weeks into one warning from its onset", () => {
    const runs = spikeRuns(weeks, [
      spike("crash", "2026-11-16"),
      spike("crash", "2026-11-09"),
      spike("fees", "2026-10-26"),
    ])
    expect(runs).toEqual([
      { cause: "fees", from: 0, to: 0 },
      { cause: "crash", from: 2, to: 3 },
    ])
  })

  it("leaves out spikes in weeks the chart doesn't show", () => {
    expect(spikeRuns(weeks, [spike("crash", "2026-06-01")])).toEqual([])
  })
})
