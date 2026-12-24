import { FittedHeading } from '../page/FittedHeading.tsx'
import { useTitle } from '../page/title.ts'
import { endSession } from '../session/session.ts'
import { Timer } from '../timer/Timer.tsx'
import { Welcome } from './Welcome.tsx'

/** For somebody who has signed in, and has no year to open yet. */
export function NoWcaIdPage({ name }: { name: string }) {
  const [firstName] = name.trim().split(/\s+/)
  useTitle('WCA Wrapped')
  return (
    <main>
      <Welcome
        heading={<FittedHeading lines={['Hi', firstName]} />}
        lead="You don’t have a WCA ID yet. You get one at your first competition, and your year will be here after it."
        person={{ id: null, name }}
        beat={{ value: '0.00', label: 'ready' }}
      >
        <button type="button" className="show-all" onClick={endSession}>
          Sign out
        </button>
      </Welcome>
      <Timer />
    </main>
  )
}
