import { Face } from '../page/Face.tsx'
import { FittedHeading } from '../page/FittedHeading.tsx'
import { useTitle } from '../page/title.ts'
import { TopBar } from '../page/TopBar.tsx'
import { RunningTimer } from '../timer/Timer.tsx'

export function LoadingPage({ personId, year }: { personId: string; year: number }) {
  useTitle(`${personId} ${year} · WCA Wrapped`)
  return (
    <main>
      <Face color="white" beat={null}>
        <TopBar personId={personId} />
        <FittedHeading lines={['One', 'cubing', 'year']} maxWidth={270} />
        <p className="lead" role="status">
          Loading.
        </p>
      </Face>
      <RunningTimer label="loading" />
    </main>
  )
}
