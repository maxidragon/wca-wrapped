import type { ReactNode } from 'react'
import { Face, Reveal } from '../page/Face.tsx'
import { Intro } from '../page/Intro.tsx'
import { TimesWall } from '../page/TimesWall.tsx'
import { roundName, shortEventName } from '../text/events.ts'
import { formatGap, formatResult } from '../text/result.ts'
import { list, ordinal, times } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import './oddities.css'

type Year = Wrapped['oddities']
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
  return (
    <>
      {repeated && (
        <Intro
          color="orange"
          beats={[
            {
              text: again(formatResult(repeated.event, 'single', repeated.value), repeated.count),
              note: `The same ${shortEventName(repeated.event)} time in ${list(citiesOf(repeated.competitions, competitions))}.`,
              value: formatResult(repeated.event, 'single', repeated.value),
              label: `${times(repeated.count)} in ${shortEventName(repeated.event)}`,
            },
          ]}
        >
          <TimesWall
            event={repeated.event}
            values={repeated.solves.values}
            marked={repeated.solves.marked}
            mode="find"
          />
        </Intro>
      )}
      {tightest ? (
        <TightestRound round={tightest} city={competitions[tightest.competition].city}>
          {attempts && <p className="lead">{`Watch out for your ${ordinal(topAttempt(attempts) + 1)} solve. ${aboutAttempts(attempts)}`}</p>}
        </TightestRound>
      ) : (
        attempts && (
          <Face
            color="orange"
            beat={{
              value: String(Math.max(...attempts)),
              label: `rounds best on attempt ${topAttempt(attempts) + 1}`,
            }}
          >
            <h2>Watch out for your {ordinal(topAttempt(attempts) + 1)} solve</h2>
            <p className="lead">{aboutAttempts(attempts)}</p>
          </Face>
        )
      )}
    </>
  )
}

/** Said as often as it happened, while that fits. */
function again(time: string, count: number): string {
  if (count > MOST_REPEATS) return `You got ${time} ${times(count)}`
  return Array.from({ length: count }, () => `${time}.`).join(' ')
}

function spreadOf({ attempts }: Tightest): number {
  return Math.max(...attempts) - Math.min(...attempts)
}

function isClose(round: Tightest): boolean {
  return spreadOf(round) <= (CLOSE * sum(round.attempts)) / round.attempts.length
}

function citiesOf(indexes: number[], competitions: Wrapped['competitions']): string[] {
  return [...new Set(indexes.map((index) => competitions[index].city))]
}

interface TightestRoundProps {
  round: Tightest
  city: string
  children: ReactNode
}

function TightestRound({ round, city, children }: TightestRoundProps) {
  const { attempts, event } = round
  const spread = spreadOf(round)
  const { value, unit } = formatGap(event, spread)
  return (
    <Face color="orange" beat={{ value, label: 'fastest to slowest' }}>
      <h2>{spread === 0 ? 'The same time, five times' : 'Now that’s consistent'}</h2>
      <p className="lead">
        {shortEventName(event)} {roundName(round)} in {city}.
        {spread > 0 && ` Only ${value} ${unit} between your best solve and your worst.`}
      </p>
      <Reveal>
        <ol className="five">
          {attempts.map((attempt, index) => (
            <li key={index}>{formatResult(event, 'single', attempt)}</li>
          ))}
        </ol>
      </Reveal>
      <div className="face-end">{children}</div>
    </Face>
  )
}

/** The rounds by which attempt was the fastest, unless they look like plain chance. */
function tellingAttempts(attempts: Year['best_attempts']): BestAttempts | null {
  if (!attempts) return null
  const rounds = sum(attempts)
  if (rounds < FEWEST_ROUNDS) return null
  const deviation = Math.sqrt((CHANCE * (1 - CHANCE)) / rounds)
  return Math.max(...attempts) / rounds - CHANCE > 2 * deviation ? attempts : null
}

function topAttempt(attempts: BestAttempts): number {
  return attempts.indexOf(Math.max(...attempts))
}

function aboutAttempts(attempts: BestAttempts): string {
  return `It was the best of the five in ${Math.max(...attempts)} of ${sum(attempts)} rounds.`
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}
