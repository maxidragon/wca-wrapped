import { useState, type CSSProperties } from 'react'
import { Avatar } from './Avatar.tsx'
import type { FaceColor } from './Face.tsx'
import { PersonPhoto } from './PersonPhoto.tsx'
import { useStart } from './start.ts'
import './cube-face.css'

/** The eight stickers around the middle one, row by row. */
const SCRAMBLED: FaceColor[] = ['red', 'yellow', 'blue', 'green', 'orange', 'orange', 'blue', 'green']
/** The sticker that has the middle one before it. */
const AFTER_MIDDLE = 4

/** The order in which `sticker-colors` shows them. */
const COLORS: FaceColor[] = ['red', 'yellow', 'blue', 'green', 'orange']
/** How long a sticker keeps a colour. All of `sticker-colors` takes this for each colour. */
const COLOR_MS = 3000

interface CubeFaceProps {
  /** Null while there is nobody to show. Without a WCA ID there is no photo to find. */
  person: { id: string | null; name: string } | null
}

/**
 * One face of a cube whose stickers keep changing colour, with the person on its middle one.
 * A cube that takes over from the one of another screen goes on from where that one was.
 */
export function CubeFace({ person }: CubeFaceProps) {
  const since = useStart('cube')
  const [shown] = useState(() => performance.now() - since)
  const sticker = (color: FaceColor, index: number) => (
    <i
      key={index}
      style={
        {
          '--sticker': `var(--${color})`,
          '--order': index,
          '--colors-passed': `${COLORS.indexOf(color) * COLOR_MS + turn(index)}ms`,
        } as CSSProperties
      }
    />
  )
  return (
    <div className="cube-face-box" aria-hidden="true">
      <div className="cube-face" style={{ '--shown': `${shown}ms` } as CSSProperties}>
        {SCRAMBLED.slice(0, AFTER_MIDDLE).map(sticker)}
        <Middle person={person} />
        {SCRAMBLED.slice(AFTER_MIDDLE).map((color, index) => sticker(color, index + AFTER_MIDDLE))}
      </div>
    </div>
  )
}

/** Spreads the changes evenly, so that one sticker changes at a time, here and there on the face. */
function turn(index: number): number {
  const count = SCRAMBLED.length
  return (((index * 3) % count) * COLOR_MS) / count
}

function Middle({ person }: Pick<CubeFaceProps, 'person'>) {
  if (person === null) return <span className="avatar" />
  const { id, name } = person
  return id === null ? <Avatar name={name} photo={null} /> : <PersonPhoto id={id} name={name} />
}
