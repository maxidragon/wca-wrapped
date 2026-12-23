import { Link } from 'react-router-dom'

/** Whose year it is, and the way back to the start. */
export function TopBar({ personId }: { personId: string }) {
  return (
    <div className="top-bar">
      <span>{personId}</span>
      <Link to="/">Start</Link>
    </div>
  )
}
