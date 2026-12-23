import { Face } from '../page/Face.tsx'
import { FittedHeading } from '../page/FittedHeading.tsx'
import { TopBar } from '../page/TopBar.tsx'
import { fullDate, MONTH_NAMES, monthOf } from '../text/dates.ts'
import { duration } from '../text/duration.ts'
import { nameLines, plural } from '../text/words.ts'
import type { Beat } from '../timer/beat.ts'
import type { Wrapped, WrappedYear } from '../wrapped/format.ts'
import { Credits } from './Credits.tsx'
import './opening.css'

export function Opening({ year }: { year: WrappedYear }) {
  const { wrapped, exported_at } = year
  const { person, competitions } = wrapped
  const perMonth = MONTH_NAMES.map((name, month) => ({
    name,
    count: competitions.filter(({ start }) => monthOf(start) === month).length,
  }))
  return (
    <Face color="white" beat={openingBeat(wrapped)}>
      <TopBar personId={person.id} />
      <FittedHeading lines={[...nameLines(person.name), String(wrapped.year)]} />
      <p className="lead">{summary(wrapped)}</p>
      {exported_at !== null && isUnfinished(wrapped.year, exported_at) && (
        <p>As of {fullDate(exported_at)}.</p>
      )}
      {competitions.length > 0 && (
        <>
          <h2>Competitions each month</h2>
          <ol className="months">
            {perMonth.map(({ name, count }) => (
              <li key={name} aria-label={`${name}: ${count}`}>
                <span>{name.slice(0, 3)}</span>
                <b className={count > 0 ? 'month' : 'month month--empty'}>{count}</b>
              </li>
            ))}
          </ol>
        </>
      )}
      <Credits exportedAt={exported_at} />
    </Face>
  )
}

function openingBeat({ competitions, totals, delegated }: Wrapped): Beat {
  if (competitions.length === 0) {
    const count = delegated?.competitions.length ?? 0
    return { value: String(count), label: count === 1 ? 'competition delegated' : 'competitions delegated' }
  }
  // Fewest Moves has no times, so a year of nothing else adds up to zero.
  if (totals.time === 0) return { value: String(totals.solves), label: totals.solves === 1 ? 'solve' : 'solves' }
  return { value: duration(totals.time), label: 'total time solving' }
}

function summary({ competitions, totals, delegated }: Wrapped): string {
  if (competitions.length === 0) {
    return `Delegated ${plural(delegated?.competitions.length ?? 0, 'competition')}.`
  }
  const amount = `${plural(competitions.length, 'competition')}, ${plural(totals.rounds, 'round')}, ${plural(totals.solves, 'solve')}.`
  const success = [
    totals.finals > 0 && plural(totals.finals, 'final'),
    totals.podiums > 0 && plural(totals.podiums, 'podium'),
  ].filter(Boolean)
  return success.length > 0 ? `${amount} ${success.join(', ')}.` : amount
}

function isUnfinished(year: number, exportedAt: string): boolean {
  return new Date(exportedAt).getUTCFullYear() <= year
}
