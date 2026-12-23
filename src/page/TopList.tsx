import type { CSSProperties } from 'react'
import { EventIcon } from './EventIcon.tsx'
import { PersonPhoto } from './PersonPhoto.tsx'
import './top-list.css'

export interface TopRow {
  /** The WCA ID of a person or the ID of an event. */
  id: string
  name: string
  /** Smaller, under the name. */
  note?: string
  value: string
}

interface TopListProps {
  /** What the rows are, which decides on the picture in each. */
  of: 'people' | 'events'
  /** The first one first. */
  rows: TopRow[]
}

/** The top of a statistic, which comes up from the last place to the first. */
export function TopList({ of, rows }: TopListProps) {
  return (
    <ol
      className="top-list"
      style={{ '--rows': rows.length } as CSSProperties}
    >
      {rows.map(({ id, name, note, value }, index) => (
        <li key={id} style={{ '--order': rows.length - 1 - index } as CSSProperties}>
          <b aria-hidden="true">{index + 1}</b>
          {of === 'people' ? <PersonPhoto id={id} name={name} /> : <EventIcon event={id} />}
          <span>
            {name}
            {note !== undefined && <small>{note}</small>}
          </span>
          <b>{value}</b>
        </li>
      ))}
    </ol>
  )
}
