import type { CSSProperties } from 'react'
import { PersonPhoto } from '../page/PersonPhoto.tsx'
import './group.css'

/** Two to five people who are level. Their names are nowhere else, so screen readers get them here. */
export function Group({ people }: { people: { id: string; name: string }[] }) {
  const columns = people.length % 2 === 0 ? 2 : 3
  const rows = Math.ceil(people.length / columns)
  return (
    <div
      className="group"
      style={{ '--columns': columns, '--rows': rows } as CSSProperties}
    >
      {people.map(({ id, name }, index) => (
        <figure key={id} style={{ '--order': index } as CSSProperties}>
          <PersonPhoto id={id} name={name} />
          <figcaption>{name}</figcaption>
        </figure>
      ))}
    </div>
  )
}
