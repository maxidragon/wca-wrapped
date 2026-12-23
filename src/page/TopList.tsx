import type { CSSProperties } from 'react'
import { PersonPhoto } from './PersonPhoto.tsx'
import './top-list.css'

export interface TopRow {
  id: string
  name: string
  /** Smaller, under the name. */
  note?: string
  value: string
}

interface TopListProps {
  /** The first one first. */
  rows: TopRow[]
  /** The rows are people, by their WCA IDs. */
  photos?: boolean
}

/** The top of a statistic, which comes up from the last place to the first. */
export function TopList({ rows, photos = false }: TopListProps) {
  return (
    <ol
      className={photos ? 'top-list top-list--photos' : 'top-list'}
      style={{ '--rows': rows.length } as CSSProperties}
    >
      {rows.map(({ id, name, note, value }, index) => (
        <li key={id} style={{ '--order': rows.length - 1 - index } as CSSProperties}>
          <b aria-hidden="true">{index + 1}</b>
          {photos && <PersonPhoto id={id} name={name} />}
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
