import { Face } from '../page/Face.tsx'
import { FittedHeading } from '../page/FittedHeading.tsx'
import { useTitle } from '../page/title.ts'
import { TopBar } from '../page/TopBar.tsx'
import { Timer } from '../timer/Timer.tsx'

interface FailedPageProps {
  personId: string
  /** The server refused because this address asked for too many years in a minute. */
  busy: boolean
  onRetry: () => void
}

export function FailedPage({ personId, busy, onRetry }: FailedPageProps) {
  useTitle('Not loaded · WCA Wrapped')
  return (
    <main>
      <Face color="white" beat={{ value: '0.00', label: 'not loaded' }}>
        <TopBar personId={personId} />
        <FittedHeading lines={['One', 'cubing', 'year']} maxWidth={270} />
        <p className="lead" role="alert">
          {busy
            ? 'Too many years were opened from your network in the last minute. Wait a moment.'
            : 'The year did not load. The server may be busy or down.'}
        </p>
        <button type="button" className="button" onClick={onRetry}>
          Try again
        </button>
      </Face>
      <Timer />
    </main>
  )
}
