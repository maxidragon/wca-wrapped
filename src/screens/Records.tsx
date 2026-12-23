import type { CSSProperties } from 'react'
import { EventName } from '../page/EventName.tsx'
import { Face } from '../page/Face.tsx'
import { Intro } from '../page/Intro.tsx'
import { useReveal } from '../page/reveal.ts'
import { Row, Rows } from '../page/Rows.tsx'
import { Swap } from '../page/Swap.tsx'
import { day, monthOf, MONTH_NAMES } from '../text/dates.ts'
import { averageName, shortEventName } from '../text/events.ts'
import { formatLimit, formatResult, type ResultType } from '../text/result.ts'
import { number, plural } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import './records.css'

type EventRecords = Wrapped['records']['events'][number]
type Improvement = NonNullable<EventRecords['single']>

/** Fewer competitions in a row than this are no streak. */
const SHORTEST_RUN = 3

export function Records({ wrapped }: { wrapped: Wrapped }) {
  const { records, competitions, events, totals } = wrapped
  const beaten = beatenSingle(wrapped)
  const run = records.run
  const runLength = run ? run.last - run.first + 1 : 0
  return (
    <>
      {beaten && <RecordsIntro {...beaten} />}
      <Face
        color="green"
        beat={{
          value: String(records.count),
          label: records.count === 1 ? 'personal record' : 'personal records',
        }}
      >
        <h2>
          {records.count > 0
            ? `${plural(records.count, 'personal record')} in ${plural(records.events.length, 'event')}`
            : 'No personal records this year'}
        </h2>
        {records.events.length > 0 && (
          <Rows>
            {records.events.map((record) => (
              <RecordRow key={record.event} record={record} competitions={competitions} />
            ))}
          </Rows>
        )}
        {run && runLength >= SHORTEST_RUN && (
          <>
            <h3>{runLength} competitions in a row with a record</h3>
            <p>
              From {placeAndMonth(competitions[run.first])} to {placeAndMonth(competitions[run.last])}
              .
            </p>
          </>
        )}
        <h3>Solves in each event</h3>
        <SolvesPerEvent events={events} />
        <p>{totals.dnfs > 0 ? `${plural(totals.dnfs, 'DNF')} among them.` : 'Not one DNF.'}</p>
      </Face>
    </>
  )
}

interface BeatenSingle {
  event: string
  before: number
  now: number
}

/** The single to open with: of the event solved most, or of the first one that has got faster. */
function beatenSingle({ best, records }: Wrapped): BeatenSingle | null {
  const beaten = records.events.flatMap(({ event, single }) =>
    // A Multi-Blind result is too long to stand alone.
    single && single.before !== null && single.before !== single.now && event !== '333mbf'
      ? { event, before: single.before, now: single.now }
      : [],
  )
  return beaten.find(({ event }) => event === best?.event) ?? beaten.at(0) ?? null
}

function RecordsIntro({ event, before, now }: BeatenSingle) {
  const name = shortEventName(event)
  const from = formatResult(event, 'single', before)
  const to = formatResult(event, 'single', now)
  return (
    <Intro
      color="green"
      beats={[
        {
          text: `Your ${name} single when the year began`,
          value: from,
          label: 'before the first competition',
        },
        { text: 'It did not last', value: to, label: `${name} single now` },
      ]}
    >
      <Swap before={from} after={to} />
    </Intro>
  )
}

interface RecordRowProps {
  record: EventRecords
  competitions: Wrapped['competitions']
}

function RecordRow({ record: { event, single, average }, competitions }: RecordRowProps) {
  const where = ({ competition }: Improvement) =>
    `${competitions[competition].city}, ${day(competitions[competition].start)}`
  const label = <EventName event={event} />
  if (single) {
    return (
      <Row label={label} value={change(event, 'single', single)}>
        Single{equalled(single)}, {where(single)}. {firstUnder(single)}
        {average && (
          <>
            <br />
            {averageName(event)}
            {equalled(average)} {change(event, 'average', average)}. {firstUnder(average)}
          </>
        )}
      </Row>
    )
  }
  if (!average) return null
  return (
    <Row label={label} value={change(event, 'average', average)}>
      {averageName(event)}
      {equalled(average)}, {where(average)}. {firstUnder(average)}
    </Row>
  )
}

function change(event: string, type: ResultType, { before, now }: Improvement): string {
  const result = formatResult(event, type, now)
  // Two Multi-Blind results do not fit next to the name of the event.
  if (before === null || before === now || event === '333mbf') return result
  return `${formatResult(event, type, before)} → ${result}`
}

function equalled({ before, now }: Improvement): string {
  return before === now ? ' equalled' : ''
}

function firstUnder({ barrier }: Improvement): string {
  return barrier === null ? '' : `First under ${formatLimit(barrier)}.`
}

function placeAndMonth({ city, start }: Wrapped['competitions'][number]): string {
  return `${city} in ${MONTH_NAMES[monthOf(start)]}`
}

function SolvesPerEvent({ events }: { events: Wrapped['events'] }) {
  const [ref, unseen] = useReveal<HTMLUListElement>()
  const most = Math.max(1, ...events.map(({ solves }) => solves))
  return (
    <ul ref={ref} className={`bars ${unseen}`}>
      {events.map(({ event, solves }) => (
        <li key={event}>
          <EventName event={event} />
          <b>{number(solves)}</b>
          <i style={{ '--share': solves / most } as CSSProperties} />
        </li>
      ))}
    </ul>
  )
}
