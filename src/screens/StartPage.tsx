import { Link } from 'react-router-dom'
import { Face } from '../page/Face.tsx'
import { FittedHeading } from '../page/FittedHeading.tsx'
import { useTitle } from '../page/title.ts'
import { endSession, type Session } from '../session/session.ts'
import { Timer } from '../timer/Timer.tsx'
import { YEARS } from '../wrapped/api.ts'
import './start.css'

const [YEAR] = YEARS

export function StartPage({ session }: { session: Session }) {
  const [firstName] = session.name.trim().split(/\s+/)
  useTitle('WCA Wrapped')
  return (
    <main>
      <Face color="white" beat={{ value: '0.00', label: 'ready' }}>
        <FittedHeading lines={['Hi', firstName]} />
        {session.wcaId === null ? (
          <p className="lead">
            You don’t have a WCA ID yet. You get one at your first competition, and your year will be
            here after it.
          </p>
        ) : (
          <>
            <p className="lead">Let’s see what your {YEAR} looked like.</p>
            <Link to={`/${session.wcaId}/${YEAR}`} className="button">
              Show my {YEAR}
            </Link>
          </>
        )}
        <button type="button" className="show-all" onClick={endSession}>
          Sign out
        </button>
      </Face>
      <Timer />
    </main>
  )
}
