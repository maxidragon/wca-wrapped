import { CubeFace } from '../page/CubeFace.tsx'
import { Face } from '../page/Face.tsx'
import { FittedHeading } from '../page/FittedHeading.tsx'
import { useTitle } from '../page/title.ts'
import { TopBar } from '../page/TopBar.tsx'
import { RunningTimer } from '../timer/Timer.tsx'

export function LoadingPage({ personId, year }: { personId: string; year: number }) {
  useTitle(`${personId} ${year} · WCA Wrapped`)
  return (
    <main>
      <Face color="yellow" beat={null}>
        <TopBar personId={personId} />
        <div className="spread">
          <div>
            <FittedHeading lines={['One', 'cubing', 'year']} maxWidth={270} />
            <p className="lead" role="status">
              Loading.
            </p>
          </div>
          <div>
            <CubeFace person={null} />
          </div>
        </div>
      </Face>
      <RunningTimer label="loading" />
    </main>
  )
}
