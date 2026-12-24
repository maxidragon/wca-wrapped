import { Scramble } from '../cube/Scramble.tsx'
import { Face, Reveal } from '../page/Face.tsx'
import { SolveBars } from '../page/SolveBars.tsx'
import { Story, type Scene } from '../page/Story.tsx'
import { TimesWall } from '../page/TimesWall.tsx'
import { day } from '../text/dates.ts'
import { roundName, shortEventName } from '../text/events.ts'
import { placeOf } from '../text/place.ts'
import { formatTime, subLimit } from '../text/result.ts'
import { number, ordinal, plural } from '../text/words.ts'
import type { Beat } from '../timer/beat.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { isBestSolve, openingSingle, type Improvement } from '../wrapped/improvements.ts'
import { useOwnScramble, type OwnScrambleSearch } from '../wrapped/own-scramble.ts'
import { isPlaceCertain, type OwnField } from '../wrapped/scramble-group.ts'
import { thisYear } from '../wrapped/years.ts'
import { recordBefore } from './record-before.tsx'
import './best.css'

type BestSolve = NonNullable<Wrapped['best']>

/** Fewer solves than this are no wall of them. */
const FEWEST_FOR_WALL = 10

/** The solves of an average. A head-to-head round has many more, too many to show those to come. */
const SOLVES_OF_ROUND = 5

export function Best({ wrapped }: { wrapped: Wrapped }) {
  const { best, competitions, person, year } = wrapped
  const own = useOwnScramble(wrapped)
  if (!best) return null
  const { event } = best
  // A round with one scramble has everybody on it, so nobody's group is in doubt.
  const wholeField = best.field && { ...best.field, ungrouped: 0, fastestUngrouped: null }
  const field: OwnField | null = own.found?.field ?? wholeField
  const scramble = own.found?.scramble ?? (best.scrambles.length === 1 ? best.scrambles[0] : null)
  const stop = competitions[best.competition]
  const short = shortEventName(event)
  const beat = { value: formatTime(best.value), label: `best ${short} single, ${placeOf(stop)}` }
  const compared = field && field.of > 1 && isPlaceCertain(field, best.value) ? field : null
  const rival = compared && aboutRival(compared, person.id)
  const under = aboutUnder(best, year)
  const scenes = bestSolveScenes(wrapped, best, beat)
  // Not once it turns out that there is no scramble to show.
  if (scramble !== null || own.looking) scenes.push(scrambleQuestion(event, beat))
  return (
    <>
      <Story color="orange" scenes={scenes} />
      <Face color="orange" beat={beat}>
        <div className="spread">
          <div>
            <h2>{compared ? onThisScramble(compared) : aboutScramble(scramble)}</h2>
            {rival && <p className="lead">{rival}</p>}
          </div>
          <div>
            {scramble !== null && (
              <Reveal>
                <Scramble event={event} scramble={scramble} />
              </Reveal>
            )}
            {best.scrambles.length > 1 && (
              <p role="status">
                {own.found === null && aboutSearch(best.scrambles.length, own)}
              </p>
            )}
            {under && <p className="under-limit face-end">{under}</p>}
          </div>
        </div>
      </Face>
    </>
  )
}

/** The record to beat, all the solves of the year, and the round in which one of them beat it. */
function bestSolveScenes(wrapped: Wrapped, best: BestSolve, beat: Beat): Scene[] {
  const { event, solves, attempt, attempts, value } = best
  const { year, competitions } = wrapped
  const short = shortEventName(event)
  const stop = competitions[best.competition]
  const opening = openingSingle(wrapped)
  const record = opening && isBestSolve(opening, wrapped) ? opening : null
  const scenes: Scene[] = []
  if (record) scenes.push(recordBefore(record, year))
  if (solves.total >= FEWEST_FOR_WALL) {
    const all = `${number(solves.total)} ${short} solves`
    scenes.push({
      beats: [
        {
          text: record ? `Then came ${all}.` : `You did ${all} ${thisYear(year)}.`,
          value: String(solves.total),
          label: `${short} solves`,
        },
      ],
      picture: <TimesWall event={event} values={solves.values} />,
    })
  }
  scenes.push({
    beats: [
      {
        text: `${placeOf(stop)}, ${short} ${roundName(best)}. ${whichSolve(attempt, attempts.length)}`,
        event,
        value: String(attempt),
        label: `solve of ${attempts.length}, ${short} ${roundName(best)}`,
      },
      {
        text: `${formatTime(value)}. ${verdict(record, year)}`,
        note: `${stop.name}, ${day(stop.start)}.`,
        ...beat,
      },
    ],
    picture: (
      <SolveBars
        event={event}
        values={attempts.slice(0, Math.max(attempt, SOLVES_OF_ROUND))}
        waitsFrom={attempt - 1}
      />
    ),
  })
  return scenes
}

/** Asked with nothing beside it, for the scramble to be the answer. */
function scrambleQuestion(event: string, beat: Beat): Scene {
  return { beats: [{ text: 'Do you remember the scramble?', event, ...beat }] }
}

function whichSolve(attempt: number, of: number): string {
  if (attempt === 1) return 'First solve.'
  if (attempt === of) return 'One solve left.'
  return `Then the ${['second', 'third', 'fourth'][attempt - 2]} solve.`
}

function verdict(record: Improvement | null, year: number): string {
  if (!record) return `Your best of ${year}.`
  return record.barrier === null ? 'New PR.' : `You’re ${subLimit(record.barrier)}.`
}

function aboutSearch(scrambles: number, { looking, failed }: OwnScrambleSearch): string {
  if (looking) return 'Looking up which scramble was yours.'
  const round = `The round had ${scrambles} scrambles`
  if (failed) return `${round}, and we couldn’t look up which one was yours.`
  return `${round}, and the comp didn’t publish who got which.`
}

function aboutScramble(scramble: string | null): string {
  return scramble === null ? 'Which scramble was it?' : 'This was your scramble'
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
  const now = `You got ${plural(count, `${subLimit(limit)} solve`)} ${thisYear(year)}.`
  if (last_year_of === 0) return now
  return `${now} In ${year - 1} you had ${last_year_count === 0 ? 'none' : number(last_year_count)}.`
}
