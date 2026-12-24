import { Link, useNavigate } from 'react-router-dom'
import { endSession, useSession } from '../session/session.ts'

/** Whose year it is, or null while nobody knows, and the way to the reader's own year or out. */
export function TopBar({ personId }: { personId: string | null }) {
  const session = useSession()
  const navigate = useNavigate()

  const signOut = () => {
    endSession()
    // Whoever signs in next gets their own year, not this one.
    navigate('/', { replace: true })
  }
  const hasOtherYear = session !== null && session.wcaId !== null && session.wcaId !== personId
  return (
    <div className="top-bar">
      <span>{personId ?? 'WCA Wrapped'}</span>
      {hasOtherYear && <Link to="/">My year</Link>}
      {session === null && personId !== null && <Link to="/">Not you?</Link>}
      {session !== null && !hasOtherYear && (
        <button type="button" onClick={signOut}>
          Sign out
        </button>
      )}
    </div>
  )
}
