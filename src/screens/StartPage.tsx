import { Link } from 'react-router-dom'
import { FittedHeading } from '../page/FittedHeading.tsx'
import { useTitle } from '../page/title.ts'
import { endSession, type Session } from '../session/session.ts'
import { Timer } from '../timer/Timer.tsx'
import { YEARS } from '../wrapped/api.ts'
import { Welcome } from './Welcome.tsx'

const [YEAR] = YEARS

export function StartPage({ session: { name, wcaId } }: { session: Session }) {
  const [firstName] = name.trim().split(/\s+/)
  useTitle('WCA Wrapped')
  return (
    <main>
      <Welcome
        heading={<FittedHeading lines={['Hi', firstName]} />}
        lead={
          wcaId === null
            ? 'You don’t have a WCA ID yet. You get one at your first competition, and your year will be here after it.'
            : `Let’s see what your ${YEAR} looked like.`
        }
        person={{ id: wcaId, name }}
        beat={{ value: '0.00', label: 'ready' }}
      >
        {wcaId !== null && (
          <Link to={`/${wcaId}/${YEAR}`} className="button">
            Show my {YEAR}
          </Link>
        )}
        <button type="button" className="show-all" onClick={endSession}>
          Sign out
        </button>
      </Welcome>
      <Timer />
    </main>
  )
}
