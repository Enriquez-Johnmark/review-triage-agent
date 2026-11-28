import type { CauseName } from "@/api/types"

/** The cause app-version spikes are measured on; red wherever it appears. */
export const CRASH = "crash"
/** The default list's catch-all cause; grey, like the causes folded into it. */
export const OTHER = "other"
/** Colours for the causes between crash and other, in the app's order. */
const SLOTS = 8

/** Each cause's colour, the same on the chart, the badges and the lists:
 *  crash red, the next eight causes one slot each in the app's order, and
 *  `other` grey. Causes past the eighth slot get no colour of their own
 *  (`null`): the chart folds them into "Other causes". */
export function causeColours(causes: readonly CauseName[]): Map<string, string | null> {
  const colours = new Map<string, string | null>()
  let slot = 0
  for (const { id } of causes) {
    if (id === CRASH) colours.set(id, "var(--cause-crash)")
    else if (id === OTHER) colours.set(id, "var(--cause-other)")
    else {
      slot += 1
      colours.set(id, slot <= SLOTS ? `var(--cause-${String(slot)})` : null)
    }
  }
  return colours
}

/** One cause's colour, for a badge or a list: grey when it has none. */
export const causeColour = (causes: readonly CauseName[], id: string | null | undefined) =>
  (id && causeColours(causes).get(id)) || "var(--cause-other)"
