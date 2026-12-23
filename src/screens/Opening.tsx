import { Face } from '../page/Face.tsx'
import { FittedHeading } from '../page/FittedHeading.tsx'
import { Stats, type Stat } from '../page/Stats.tsx'
import { TopBar } from '../page/TopBar.tsx'
import { day, fullDate } from '../text/dates.ts'
import { duration } from '../text/duration.ts'
import { nameLines, noun, number } from '../text/words.ts'
import type { Beat } from '../timer/beat.ts'
import type { Wrapped, WrappedYear } from '../wrapped/format.ts'

export function Opening({ year }: { year: WrappedYear }) {
  const { wrapped, exported_at } = year
  const { person, competitions } = wrapped
  return (
    <Face color="white" beat={openingBeat(wrapped)}>
      <TopBar personId={person.id} />
      <div className="spread">
        <div>
          <FittedHeading lines={[...nameLines(person.name), String(wrapped.year)]} />
        </div>
        <div>
          <div className="face-end">
            <Stats stats={stats(wrapped)} />
            {competitions.length === 1 && (
              <p>
                {wrapped.first_year ? 'Your very first comp:' : 'Your one comp:'} {competitions[0].name},{' '}
                {day(competitions[0].start)}.
              </p>
            )}
            {exported_at !== null && isUnfinished(wrapped.year, exported_at) && (
              <p>Results up to {fullDate(exported_at)}.</p>
            )}
          </div>
        </div>
      </div>
    </Face>
  )
}

function openingBeat({ competitions, totals, delegated }: Wrapped): Beat {
  if (competitions.length === 0) {
    const count = delegated?.competitions.length ?? 0
    return { value: String(count), label: `${noun(count, 'comp')} delegated` }
  }
  // Fewest Moves has no times, so a year of nothing else adds up to zero.
  if (totals.time === 0) return { value: String(totals.solves), label: noun(totals.solves, 'solve') }
  return { value: duration(totals.time), label: 'total time solving' }
}

function stats({ competitions, totals, delegated }: Wrapped): Stat[] {
  if (competitions.length === 0) {
    const count = delegated?.competitions.length ?? 0
    return [{ value: number(count), label: `${noun(count, 'comp')} delegated` }]
  }
  const best = [
    { count: totals.podiums, name: 'podium' },
    { count: totals.finals, name: 'final' },
    { count: totals.rounds, name: 'round' },
  ].find(({ count }) => count > 0)
  return [
    { count: competitions.length, name: 'comp' },
    { count: totals.solves, name: 'solve' },
    ...(best ? [best] : []),
  ].map(({ count, name }) => ({ value: number(count), label: noun(count, name) }))
}

function isUnfinished(year: number, exportedAt: string): boolean {
  return new Date(exportedAt).getUTCFullYear() <= year
}
