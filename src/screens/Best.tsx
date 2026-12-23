import type { CSSProperties } from 'react'
import { Scramble } from '../cube/Scramble.tsx'
import { Attempts } from '../page/Attempts.tsx'
import { Face } from '../page/Face.tsx'
import { Intro } from '../page/Intro.tsx'
import { useReveal } from '../page/reveal.ts'
import { Row, Rows } from '../page/Rows.tsx'
import { TimesWall } from '../page/TimesWall.tsx'
import { day } from '../text/dates.ts'
import { eventName, roundName, shortEventName } from '../text/events.ts'
import { formatLimit, formatResult, formatTime } from '../text/result.ts'
import { number, ordinal, plural, times } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { useOwnScramble, type OwnScrambleSearch } from '../wrapped/own-scramble.ts'
import { isPlaceCertain, type OwnField } from '../wrapped/scramble-group.ts'
import './best.css'

type BestSolve = NonNullable<Wrapped['best']>
type Field = NonNullable<BestSolve['field']>

/** Fewer solves than this are no wall of them. */
const FEWEST_FOR_INTRO = 10

export function Best({ wrapped }: { wrapped: Wrapped }) {
  const { best, competitions, person } = wrapped
  const own = useOwnScramble(wrapped)
  if (!best) return null
  const { event, solves } = best
  // A round with one scramble has everybody on it, so nobody's group is in doubt.
  const wholeField = best.field && { ...best.field, ungrouped: 0, fastestUngrouped: null }
  const field: OwnField | null = own.found?.field ?? wholeField
  const scramble = own.found?.scramble ?? (best.scrambles.length === 1 ? best.scrambles[0] : null)
  const stop = competitions[best.competition]
  const short = shortEventName(event)
  const beat = { value: formatTime(best.value), label: `${eventName(event)}, ${stop.city}` }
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
            { text: 'None was faster than this one', ...beat },
          ]}
        >
          <TimesWall event={event} values={solves.values} marked={solves.marked} mode="lift" />
        </Intro>
      )}
      <Face color="orange" beat={beat}>
        <h2>
          {field && field.of > 1 && isPlaceCertain(field, best.value)
            ? onThisScramble(field)
            : `Best solve: ${stop.city}, ${day(stop.start)}`}
        </h2>
        {scramble !== null && <Scramble event={event} scramble={scramble} />}
        {field && field.of > 1 && (
          <>
            <h3>
              {field.ungrouped === 0
                ? 'Same scramble, everyone’s time'
                : 'Same scramble, by assigned group'}
            </h3>
            <Race field={field} personId={person.id} />
            {field.ungrouped > 0 && <p>{aboutUngrouped(field)}</p>}
          </>
        )}
        <h3>The whole round</h3>
        <Attempts event={event} attempts={best.attempts} />
        <p>
          {stop.name}, {roundName(best)}. {wholeRound(best)}
        </p>
        {best.scrambles.length > 1 && (
          <p role="status">{aboutGroups(best.scrambles.length, own)}</p>
        )}
        <Under best={best} />
        <Rolling best={best} competitions={competitions} />
      </Face>
    </>
  )
}

function aboutGroups(scrambles: number, { found, looking, failed }: OwnScrambleSearch): string {
  const round = `The round had ${scrambles} scramble groups`
  if (looking) return `${round}. Looking up which one was yours…`
  if (failed) return `${round}, and looking up which one was yours did not work.`
  if (!found) return `${round}, so there is no telling who else got this one.`
  return `${round}. You were assigned to group ${found.group}, and this is its scramble.`
}

function onThisScramble({ place, of, ungrouped }: OwnField): string {
  const finish = place === 1 ? 'Fastest' : ordinal(place)
  // With somebody's group unknown there is no saying how many had the scramble.
  return ungrouped === 0
    ? `${finish} of ${number(of)} on this scramble`
    : `${finish} on this scramble`
}

function aboutUngrouped(field: OwnField): string {
  const { ungrouped, times } = field
  const missing =
    ungrouped === 1
      ? 'One person with a time is not here, because the competition does not say which group they were in.'
      : `${number(ungrouped)} people with a time are not here, because the competition does not say which group they were in.`
  return times.every(({ value }) => isPlaceCertain(field, value))
    ? missing
    : `${missing} Places that could change because of that are left blank.`
}

function wholeRound({ attempts, event, average, place, of }: BestSolve): string {
  const finish = `${ordinal(place)} of ${number(of)}.`
  // A round of one or two attempts has no average.
  if (average === 0) return `Finished ${finish}`
  const name = attempts.length === 5 ? 'Average' : 'Mean'
  return `${name} ${formatResult(event, 'average', average)}, ${finish}`
}

function Race({ field, personId }: { field: OwnField; personId: string }) {
  const [ref, unseen] = useReveal<HTMLOListElement>()
  const slowest = Math.max(...field.times.map(({ value }) => value))
  return (
    <ol ref={ref} className={`race ${unseen}`}>
      {field.times.map(({ id, name, place, value }, index) => (
        <li
          key={id}
          className={[
            id === personId && 'race-own',
            index > 0 && isGap(field.times, index) && 'race-after-gap',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <span>{isPlaceCertain(field, value) && place}</span>
          <span>{name}</span>
          <b>{formatTime(value)}</b>
          <i style={{ '--share': value / slowest } as CSSProperties} />
        </li>
      ))}
    </ol>
  )
}

/** Whether people are left out between this one and the one before. */
function isGap(times: Field['times'], index: number): boolean {
  const before = times[index - 1].place
  const sharing = times.filter(({ place }) => place === before).length
  return times[index].place > before + sharing
}

function Under({ best: { under, event } }: { best: BestSolve }) {
  if (!under || under.count === under.of) return null
  const { limit, count, of, last_year_count, last_year_of } = under
  const lastYear =
    last_year_count > 0
      ? ` Last year: ${number(last_year_count)} in ${number(last_year_of)}.`
      : ` Last year: not once in ${number(last_year_of)}.`
  return (
    <>
      <h3>
        Under {formatLimit(limit)} {times(count)}
      </h3>
      <p>
        In {plural(of, `${shortEventName(event)} solve`)}.{last_year_of > 0 && lastYear}
      </p>
    </>
  )
}

interface RollingProps {
  best: BestSolve
  competitions: Wrapped['competitions']
}

function Rolling({ best: { rolling, event }, competitions }: RollingProps) {
  if (rolling.length === 0) return null
  return (
    <>
      <h3>Every official {shortEventName(event)} solve in a row</h3>
      <Rows>
        {rolling.map(({ size, value, first, last, last_year }) => {
          const from = competitions[first]
          const to = competitions[last]
          return (
            <Row
              key={size}
              label={`Best Ao${size}`}
              value={
                last_year === null
                  ? formatTime(value)
                  : `${formatTime(last_year)} → ${formatTime(value)}`
              }
            >
              {first === last
                ? `${from.city}, ${day(from.start)}.`
                : `From ${from.city} to ${to.city}, ${day(from.start)} to ${day(to.start)}.`}
            </Row>
          )
        })}
      </Rows>
      {rolling.some(({ last_year }) => last_year !== null) && (
        <p>The first time is last year’s best.</p>
      )}
    </>
  )
}
