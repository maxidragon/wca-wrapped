import type { CSSProperties } from 'react'
import { SolveBars } from '../page/SolveBars.tsx'
import { Story, type Scene } from '../page/Story.tsx'
import { TimesWall } from '../page/TimesWall.tsx'
import { roundName, shortEventName } from '../text/events.ts'
import { placeOf } from '../text/place.ts'
import { formatGap, formatResult } from '../text/result.ts'
import { list, noun, times } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import './oddities.css'

type Year = Wrapped['oddities']
type Repeated = NonNullable<Year['repeated']>
type Tightest = NonNullable<Year['tightest']>
type BestAttempts = NonNullable<Year['best_attempts']>

const FEWEST_ROUNDS = 20
const MOST_REPEATS = 3
/** Five solves are close together within this share of their average. */
const CLOSE = 0.15
/** What each of five attempts gets when none is better than the others. */
const CHANCE = 0.2

export function Oddities({ wrapped }: { wrapped: Wrapped }) {
  const { competitions, oddities } = wrapped
  const { repeated } = oddities
  const tightest = oddities.tightest && isClose(oddities.tightest) ? oddities.tightest : null
  const attempts = tellingAttempts(oddities.best_attempts)
  const scenes: Scene[] = []
  if (repeated) scenes.push(repeatedScene(repeated, competitions))
  if (tightest) scenes.push(tightestScene(tightest, placeOf(competitions[tightest.competition])))
  // One story about rounds of five is enough.
  else if (attempts) scenes.push(attemptsScene(attempts))
  return scenes.length > 0 && <Story color="orange" scenes={scenes} />
}

/** Lets the reader look for it before it is marked. */
function repeatedScene(repeated: Repeated, competitions: Wrapped['competitions']): Scene {
  const { event, solves, count } = repeated
  const name = shortEventName(event)
  const time = formatResult(event, 'single', repeated.value)
  return {
    beats: [
      {
        text: `Your ${name} solves. Notice anything?`,
        event,
        value: String(solves.total),
        label: `${name} solves`,
      },
      {
        text: again(time, count),
        note: `The same ${name} time in ${list(citiesOf(repeated.competitions, competitions))}.`,
        value: time,
        label: `${times(count)} in ${name}`,
      },
    ],
    picture: <TimesWall event={event} values={solves.values} marked={solves.marked} />,
  }
}

function tightestScene(round: Tightest, place: string): Scene {
  const { attempts, event } = round
  const spread = spreadOf(round)
  const { value, unit } = formatGap(event, spread)
  return {
    beats: [
      {
        text: `${place}, ${shortEventName(event)} ${roundName(round)}. Look at this.`,
        event,
        value: String(attempts.length),
        label: noun(attempts.length, 'solve'),
      },
      {
        text:
          spread === 0
            ? 'The same time. Five times.'
            : `${value} ${unit} between the best and the worst.`,
        note: consistency(spread / round.average),
        value,
        label: 'fastest to slowest',
      },
    ],
    picture: <SolveBars event={event} values={attempts} />,
  }
}

function attemptsScene(attempts: BestAttempts): Scene {
  const most = Math.max(...attempts)
  const top = attempts.indexOf(most)
  const rounds = sum(attempts)
  return {
    beats: [
      {
        text: 'Which of your five solves is the best one most often?',
        value: String(rounds),
        label: 'rounds of five',
      },
      {
        text: `The ${['first', 'second', 'third', 'fourth', 'last'][top]} one.`,
        note: `It was your best in ${most} of ${rounds} rounds.`,
        value: String(most),
        label: `rounds best on solve ${top + 1}`,
      },
    ],
    picture: (
      <ol className="attempts" aria-hidden="true">
        {attempts.map((count, index) => (
          <li
            key={index}
            className={index === top ? 'attempts-top' : undefined}
            style={{ '--share': count / most } as CSSProperties}
          >
            {index + 1}
          </li>
        ))}
      </ol>
    ),
  }
}

/** Said as often as it happened, while that fits. */
function again(time: string, count: number): string {
  if (count > MOST_REPEATS) return `You got ${time} ${times(count)}`
  return Array.from({ length: count }, () => `${time}.`).join(' ')
}

function spreadOf({ attempts }: Tightest): number {
  return Math.max(...attempts) - Math.min(...attempts)
}

/** Rounds are compared by this share: in seconds the shortest event would always win. */
function consistency(share: number): string {
  if (share === 0) return 'That’s pretty consistent.'
  const percent = Math.round(100 * share)
  return `That’s ${percent < 1 ? 'under 1' : percent}% of your average. Pretty consistent.`
}

function isClose(round: Tightest): boolean {
  return spreadOf(round) <= (CLOSE * sum(round.attempts)) / round.attempts.length
}

function citiesOf(indexes: number[], competitions: Wrapped['competitions']): string[] {
  return [...new Set(indexes.map((index) => placeOf(competitions[index])))]
}

/** The rounds by which attempt was the fastest, unless they look like plain chance. */
function tellingAttempts(attempts: Year['best_attempts']): BestAttempts | null {
  if (!attempts) return null
  const rounds = sum(attempts)
  if (rounds < FEWEST_ROUNDS) return null
  const deviation = Math.sqrt((CHANCE * (1 - CHANCE)) / rounds)
  return Math.max(...attempts) / rounds - CHANCE > 2 * deviation ? attempts : null
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}
