import { CubeFace } from '../page/CubeFace.tsx'
import { Face } from '../page/Face.tsx'
import { FittedHeading } from '../page/FittedHeading.tsx'
import { useStart } from '../page/start.ts'
import { Stats } from '../page/Stats.tsx'
import { useTitle } from '../page/title.ts'
import { TopBar } from '../page/TopBar.tsx'
import { YearHeading } from '../page/YearHeading.tsx'
import { nameLines } from '../text/words.ts'
import { RunningTimer } from '../timer/Timer.tsx'

const STATS_TO_COME = ['comps', 'solves', 'podiums'].map((label) => ({ value: '0', label }))

interface LoadingPageProps {
  /** Null until signing in has told who the reader is. */
  personId: string | null
  /** Null when only the WCA ID is known. */
  name: string | null
  year: number
}

/** Looks like the first screen of the year already, as far as it is known whose year it is. */
export function LoadingPage({ personId, name, year }: LoadingPageProps) {
  useTitle(personId === null ? 'WCA Wrapped' : `${name ?? personId} ${year} · WCA Wrapped`)
  const since = useStart('wait')
  const doing = personId === null ? 'signing in' : 'loading'
  return (
    <main>
      <Face color="yellow" beat={null}>
        <TopBar personId={personId} />
        <div className="spread">
          <div>
            {personId === null || name === null ? (
              <FittedHeading lines={['One', 'cubing', 'year']} maxWidth={270} />
            ) : (
              <YearHeading lines={nameLines(name)} personId={personId} year={year} />
            )}
            {/* The timer shows it to everybody else. */}
            <p className="visually-hidden" role="status">
              {personId === null ? 'Signing in.' : 'Loading.'}
            </p>
          </div>
          <div>
            <CubeFace person={name === null ? null : { id: personId, name }} />
            {/* Keeps the room of what comes with the year, so that the cube does not jump then. */}
            <div className="face-end invisible" aria-hidden="true">
              <Stats stats={STATS_TO_COME} />
              <p>Results</p>
            </div>
          </div>
        </div>
      </Face>
      <RunningTimer label={doing} since={since} />
    </main>
  )
}
