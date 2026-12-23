import { Link } from 'react-router-dom'

/** Whose year it is, and the way to somebody else's. */
export function TopBar({ personId }: { personId: string }) {
  return (
    <div className="top-bar">
      <span>{personId}</span>
      <Link to="/">Change</Link>
    </div>
  )
}
