import type { CSSProperties } from 'react'
import { BigValue } from '../page/BigValue.tsx'
import { EventIcon } from '../page/EventIcon.tsx'
import { Story, type Scene, type StoryBeat } from '../page/Story.tsx'
import { shortEventName } from '../text/events.ts'
import { formatGap, formatResult, resultName, subLimit, type ResultType } from '../text/result.ts'
import { noun, plural } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import {
  improvements,
  isBestSolve,
  openingSingle,
  type Improvement,
} from '../wrapped/improvements.ts'
import { recordBefore } from './record-before.tsx'
import './records.css'

/** Fewer competitions in a row than this are no streak. */
const SHORTEST_RUN = 3
const MOST_SHOWN = 4

/** How many records there were, after the one that has the best solve's story or one of its own. */
export function Records({ wrapped }: { wrapped: Wrapped }) {
  const improved = improvements(wrapped)
  const opening = openingSingle(wrapped)
  // A year in which every result is the first has nothing to compare them with.
  const rows =
    improved.length > 0
      ? improved.filter(({ event }) => event !== opening?.event)
      : firstResults(wrapped)
  const shown = rows.slice(0, MOST_SHOWN)
  const scenes: Scene[] = [
    {
      beats: [countBeat(wrapped, opening !== null)],
      ...(shown.length > 0 && { picture: <Faster rows={shown} /> }),
    },
  ]
  if (opening && !isBestSolve(opening, wrapped)) {
    scenes.unshift(recordBefore(opening, wrapped.year), recordNow(opening))
  }
  return <Story color="green" scenes={scenes} />
}

function countBeat({ records, totals, first_year, year }: Wrapped, opened: boolean): StoryBeat {
  const { count, run } = records
  const beat = { value: String(count), label: noun(count, 'PR') }
  if (count === 0) {
    return { ...beat, text: `${plural(totals.solves, 'solve')}. No PRs. It happens.` }
  }
  const streak = run ? run.last - run.first + 1 : 0
  return {
    ...beat,
    text: aboutCount(count, { opened, first_year, year }),
    ...(streak >= SHORTEST_RUN && { note: `At least one at ${streak} comps in a row.` }),
  }
}

interface CountContext {
  /** One of them has just been told about. */
  opened: boolean
  first_year: boolean
  year: number
}

function aboutCount(count: number, { opened, first_year, year }: CountContext): string {
  if (first_year) return `Your first ${plural(count, 'PR')}.`
  if (!opened) return `You got ${plural(count, 'PR')} this year.`
  return count === 1 ? `That was your one PR of ${year}.` : `And that’s just one of your ${plural(count, 'PR')}.`
}

function recordNow(single: Improvement): Scene {
  const { event, now, barrier } = single
  const value = formatResult(event, 'single', now)
  return {
    beats: [
      {
        text:
          barrier === null
            ? `And then you took ${takenOff(single)} off it.`
            : `And then… You’re ${subLimit(barrier)}.`,
        value,
        label: `best ${shortEventName(event)} single`,
      },
    ],
    picture: <BigValue value={value} />,
    snug: true,
  }
}

function takenOff({ event, before, now }: Improvement): string {
  if (event === '333fm') return plural(before - now, 'move')
  const { value, unit } = formatGap(event, before - now)
  return `${value} ${unit}`
}

interface Row {
  event: string
  type: ResultType
  before: number | null
  now: number
}

function firstResults({ records }: Wrapped): Row[] {
  return records.events.flatMap(({ event, single }) =>
    single?.before === null ? [{ event, type: 'single', before: null, now: single.now }] : [],
  )
}

function Faster({ rows }: { rows: Row[] }) {
  const results = rows.map(({ event, type, now }) => formatResult(event, type, now))
  const longest = Math.max(...results.map((result) => result.length))
  return (
    <ul className="faster" style={{ '--longest': longest } as CSSProperties}>
      {rows.map(({ event, type, before }, index) => (
        <li key={event}>
          <EventIcon event={event} />
          <span>
            {resultName(event, type)}
            {before !== null && <small>was {formatResult(event, type, before)}</small>}
          </span>
          <b>{results[index]}</b>
        </li>
      ))}
    </ul>
  )
}
