import { Link } from 'react-router-dom'

/** Whose year it is, or null while nobody knows, and the way back to the start. */
export function TopBar({ personId }: { personId: string | null }) {
  return (
    <div className="top-bar">
      <span>{personId ?? 'WCA Wrapped'}</span>
      {personId !== null && <Link to="/">Start</Link>}
    </div>
  )
}
