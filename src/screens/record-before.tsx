import { BigValue } from '../page/BigValue.tsx'
import type { Scene } from '../page/Story.tsx'
import { shortEventName } from '../text/events.ts'
import { formatGap, formatResult, subLimit } from '../text/result.ts'
import type { Improvement } from '../wrapped/improvements.ts'

/** A record this close to a round time, as a share of it, was nearly under it. */
const NEARLY = 0.05

/** The record that the year started with. */
export function recordBefore({ event, before, barrier }: Improvement, year: number): Scene {
  const name = shortEventName(event)
  const value = formatResult(event, 'single', before)
  // Under a round time is at least a hundredth under it.
  const away = barrier === null ? null : before - barrier + 1
  const nearly = barrier !== null && away !== null && away <= barrier * NEARLY
  const { value: gap, unit } = formatGap(event, away ?? 0)
  return {
    beats: [
      {
        text: nearly
          ? `${year} starts. You’re ${gap} ${unit} away from a ${subLimit(barrier)} ${name}.`
          : `${year} starts. This is your ${name} PR.`,
        event,
        value,
        label: `${name} single, ${year - 1}`,
      },
    ],
    picture: <BigValue value={value} />,
    snug: true,
  }
}
