import { Scramble } from '../cube/Scramble.tsx'
import { Face, Reveal } from '../page/Face.tsx'
import { Intro } from '../page/Intro.tsx'
import { TimesWall } from '../page/TimesWall.tsx'
import { day } from '../text/dates.ts'
import { shortEventName } from '../text/events.ts'
import { formatTime, subLimit } from '../text/result.ts'
import { number, ordinal, plural } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { useOwnScramble, type OwnScrambleSearch } from '../wrapped/own-scramble.ts'
import { isPlaceCertain, type OwnField } from '../wrapped/scramble-group.ts'

type BestSolve = NonNullable<Wrapped['best']>

/** Fewer solves than this are no wall of them. */
const FEWEST_FOR_INTRO = 10

export function Best({ wrapped }: { wrapped: Wrapped }) {
  const { best, competitions, person, year } = wrapped
  const own = useOwnScramble(wrapped)
  if (!best) return null
  const { event, solves } = best
  // A round with one scramble has everybody on it, so nobody's group is in doubt.
  const wholeField = best.field && { ...best.field, ungrouped: 0, fastestUngrouped: null }
  const field: OwnField | null = own.found?.field ?? wholeField
  const scramble = own.found?.scramble ?? (best.scrambles.length === 1 ? best.scrambles[0] : null)
  const stop = competitions[best.competition]
  const short = shortEventName(event)
  const beat = { value: formatTime(best.value), label: `best ${short} single, ${stop.city}` }
  const compared = field && field.of > 1 && isPlaceCertain(field, best.value) ? field : null
  const rival = compared && aboutRival(compared, person.id)
  const under = aboutUnder(best, year)
  return (
    <>
      {solves.total >= FEWEST_FOR_INTRO && (
        <Intro
          color="orange"
          beats={[
            {
              text: `You did ${number(solves.total)} ${short} solves`,
              value: String(solves.total),
              label: `${short} solves`,
            },
            { text: 'This was the best one', note: `${stop.name}, ${day(stop.start)}.`, ...beat },
          ]}
        >
          <TimesWall event={event} values={solves.values} marked={solves.marked} mode="lift" />
        </Intro>
      )}
      <Face color="orange" beat={beat}>
        <h2>
          {compared ? onThisScramble(compared) : `Your best solve, in ${stop.city}`}
        </h2>
        {rival && <p className="lead">{rival}</p>}
        {scramble !== null && (
          <Reveal>
            <Scramble event={event} scramble={scramble} />
          </Reveal>
        )}
        {best.scrambles.length > 1 && (
          <p role="status">{aboutGroups(best.scrambles.length, own)}</p>
        )}
        {under && <p className="lead face-end">{under}</p>}
      </Face>
    </>
  )
}

function aboutGroups(scrambles: number, { found, looking, failed }: OwnScrambleSearch): string {
  if (looking) return 'Looking up which scramble was yours.'
  if (found) return `You were in group ${found.group}, so this was your scramble.`
  const round = `The round had ${scrambles} scrambles`
  if (failed) return `${round}, and we couldn’t look up which one was yours.`
  return `${round}, and the comp didn’t publish who got which.`
}

function onThisScramble({ place, of, ungrouped }: OwnField): string {
  // With somebody's group unknown there is no saying how many had the scramble.
  if (ungrouped > 0) {
    return place === 1
      ? 'Nobody beat you on this scramble'
      : `You were ${ordinal(place)} on this scramble`
  }
  const own = place === 1 ? 'You were the fastest' : `You were ${ordinal(place)}`
  return `${number(of)} people got this scramble. ${own}.`
}

/** The fastest of the others, unless somebody whose group is unknown could have been faster. */
function aboutRival(field: OwnField, personId: string): string | null {
  const own = field.times.find(({ id }) => id === personId)
  const rival = field.times
    .filter(({ id }) => id !== personId)
    .reduce<(typeof field.times)[number] | null>(
      (first, other) => (first === null || other.value < first.value ? other : first),
      null,
    )
  if (!own || !rival || !isPlaceCertain(field, rival.value)) return null
  if (rival.value === own.value) return `${rival.name} got exactly the same time.`
  return rival.value < own.value
    ? `${rival.name} was the fastest, with ${formatTime(rival.value)}.`
    : `${rival.name} came closest, with ${formatTime(rival.value)}.`
}

function aboutUnder({ under }: BestSolve, year: number): string | null {
  // A limit that every solve was under says nothing.
  if (!under || under.count === under.of) return null
  const { limit, count, last_year_count, last_year_of } = under
  const now = `You got ${plural(count, `${subLimit(limit)} solve`)} this year.`
  if (last_year_of === 0) return now
  return `${now} In ${year - 1} you had ${last_year_count === 0 ? 'none' : number(last_year_count)}.`
}
