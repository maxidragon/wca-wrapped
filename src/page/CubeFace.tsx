import type { CSSProperties } from 'react'
import { Avatar } from './Avatar.tsx'
import type { FaceColor } from './Face.tsx'
import { PersonPhoto } from './PersonPhoto.tsx'
import './cube-face.css'

/** The eight stickers around the middle one, row by row. */
const SCRAMBLED: FaceColor[] = ['red', 'yellow', 'blue', 'green', 'orange', 'orange', 'blue', 'green']
/** The sticker that has the middle one before it. */
const AFTER_MIDDLE = 4

interface CubeFaceProps {
  /** Null while there is nobody to show. Without a WCA ID there is no photo to find. */
  person: { id: string | null; name: string } | null
  /** The stickers turn to one colour once they are there. */
  solving?: boolean
}

/** One face of a scrambled cube, with the person on its middle sticker. */
export function CubeFace({ person, solving = false }: CubeFaceProps) {
  const sticker = (color: FaceColor, index: number) => (
    <i key={index} style={{ '--sticker': `var(--${color})`, '--order': index } as CSSProperties} />
  )
  return (
    <div className="cube-face-box" aria-hidden="true">
      <div className={solving ? 'cube-face cube-face--solving' : 'cube-face'}>
        {SCRAMBLED.slice(0, AFTER_MIDDLE).map(sticker)}
        <Middle person={person} />
        {SCRAMBLED.slice(AFTER_MIDDLE).map((color, index) => sticker(color, index + AFTER_MIDDLE))}
      </div>
    </div>
  )
}

function Middle({ person }: Pick<CubeFaceProps, 'person'>) {
  if (person === null) return <span className="avatar" />
  const { id, name } = person
  return id === null ? <Avatar name={name} photo={null} /> : <PersonPhoto id={id} name={name} />
}
