import type { CSSProperties } from 'react'
import { EventIcon } from '../page/EventIcon.tsx'
import './event-list.css'

export interface EventRow {
  event: string
  name: string
  /** Smaller, under the name. */
  note?: string
  value: string
}

/** One large value for each event, in no order of places. */
export function EventList({ rows }: { rows: EventRow[] }) {
  const longest = Math.max(...rows.map(({ value }) => value.length))
  return (
    <ul
      className="event-list"
      style={{ '--rows': rows.length, '--longest': longest } as CSSProperties}
    >
      {rows.map(({ event, name, note, value }, index) => (
        <li key={index}>
          <EventIcon event={event} />
          <span>
            {name}
            {note !== undefined && <small>{note}</small>}
          </span>
          <b>{value}</b>
        </li>
      ))}
    </ul>
  )
}
