import type { CSSProperties } from 'react'
import { Attempts } from '../page/Attempts.tsx'
import { Face } from '../page/Face.tsx'
import { Intro } from '../page/Intro.tsx'
import { useReveal } from '../page/reveal.ts'
import { TimesWall } from '../page/TimesWall.tsx'
import { averageName, eventName, roundName } from '../text/events.ts'
import { formatGap, formatResult, formatTime } from '../text/result.ts'
import { list, number, ordinal, times } from '../text/words.ts'
import type { Beat } from '../timer/beat.ts'
import type { Wrapped } from '../wrapped/format.ts'
import './oddities.css'

type Year = Wrapped['oddities']
type Repeated = NonNullable<Year['repeated']>
type Tightest = NonNullable<Year['tightest']>
type Counting = NonNullable<Year['counting']>
type BestAttempts = NonNullable<Year['best_attempts']>

/** A page of small print needs some print. */
const FEWEST_SOLVES = 100
const FEWEST_ROUNDS = 20
/** What each of five attempts gets when none is better than the others. */
const CHANCE = 0.2

export function Oddities({ wrapped }: { wrapped: Wrapped }) {
  const { competitions } = wrapped
  const { repeated, tightest, counting } = wrapped.oddities
  const attempts = tellingAttempts(wrapped.oddities.best_attempts)
  const beat = faceBeat({ repeated, tightest, counting, attempts })
  if (!beat) return null
  return (
    <>
      {repeated && wrapped.totals.solves >= FEWEST_SOLVES && (
        <Intro
          color="orange"
          beats={[
            {
              text: `Look at ${number(wrapped.totals.solves)} solves long enough and odd things turn up`,
              value: String(wrapped.totals.solves),
              label: 'solves',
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
      <Face color="orange" beat={beat}>
        {repeated ? (
          <>
            <h2>
              {formatResult(repeated.event, 'single', repeated.value)} came up{' '}
              {times(repeated.count)}
            </h2>
            <p className="lead">
              {eventName(repeated.event)}, your most repeated time:{' '}
              {list([...new Set(repeated.competitions.map((index) => competitions[index].city))])}.
            </p>
          </>
        ) : (
          <h2>Small print of the year</h2>
        )}
        {tightest && <TightestRound round={tightest} competitions={competitions} />}
        {counting && (
          <>
            <h3>{formatTime(counting.value)}, the best solve that counted</h3>
            <p>
              An average of five drops the fastest solve. This was the fastest one left in:{' '}
              {competitions[counting.competition].name}, {eventName(counting.event)}{' '}
              {roundName(counting)}.
            </p>
          </>
        )}
        {attempts && <BestAttempt attempts={attempts} />}
      </Face>
    </>
  )
}

interface TightestRoundProps {
  round: Tightest
  competitions: Wrapped['competitions']
}

function TightestRound({ round, competitions }: TightestRoundProps) {
  const { value, unit } = formatGap(round.event, spread(round))
  return (
    <>
      <h3>{spread(round) === 0 ? 'Five solves, one time' : `Five solves, ${value} ${unit} apart`}</h3>
      <Attempts event={round.event} attempts={round.attempts} />
      <p>
        {eventName(round.event)} {roundName(round)}, {competitions[round.competition].name}. Your
        tightest {averageName(round.event).toLowerCase()}.
      </p>
    </>
  )
}

interface Blocks {
  repeated: Repeated | null
  tightest: Tightest | null
  counting: Counting | null
  attempts: BestAttempts | null
}

function faceBeat({ repeated, tightest, counting, attempts }: Blocks): Beat | null {
  if (repeated) {
    return {
      value: formatResult(repeated.event, 'single', repeated.value),
      label: `${times(repeated.count)} in ${eventName(repeated.event)}`,
    }
  }
  if (tightest) return { value: formatTime(spread(tightest)), label: 'fastest to slowest' }
  if (counting) return { value: formatTime(counting.value), label: 'best solve that counted' }
  if (attempts) {
    return { value: String(Math.max(...attempts)), label: `rounds best on attempt ${topAttempt(attempts) + 1}` }
  }
  return null
}

function spread({ attempts }: Tightest): number {
  return Math.max(...attempts) - Math.min(...attempts)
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

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

function BestAttempt({ attempts }: { attempts: BestAttempts }) {
  const [ref, unseen] = useReveal<HTMLOListElement>()
  const rounds = sum(attempts)
  const most = Math.max(...attempts)
  const top = topAttempt(attempts)
  return (
    <>
      <h3>{ordinal(top + 1)} attempt, best attempt</h3>
      <ol
        ref={ref}
        className={`best-attempts ${unseen}`}
        style={{ '--chance': (CHANCE * rounds) / most } as CSSProperties}
      >
        {attempts.map((count, index) => (
          <li key={index} aria-label={`${ordinal(index + 1)} attempt: ${count}`}>
            <i style={{ '--share': count / most } as CSSProperties} />
            <b>{count}</b>
            <span>{ordinal(index + 1)}</span>
          </li>
        ))}
      </ol>
      <p>
        It was the fastest of the five in {most} of {rounds} rounds. Chance alone would give about{' '}
        {Math.round(CHANCE * rounds)}, the dashed line.
      </p>
    </>
  )
}
