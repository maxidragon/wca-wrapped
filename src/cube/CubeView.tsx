import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Side } from './facelets.ts'
import './cube.css'

const DEGREES_PER_PIXEL = 0.7
const KEY_TURN = 45
/** A finger that moved less than this tapped. */
const TAP = 6

const TURNED_TO: Record<Side, string> = {
  F: '',
  B: 'rotateY(180deg)',
  R: 'rotateY(90deg)',
  L: 'rotateY(-90deg)',
  U: 'rotateX(90deg)',
  D: 'rotateX(-90deg)',
}

interface Drag {
  x: number
  distance: number
}

/** A cube to turn around with a finger, a mouse or the arrow keys. */
export function CubeView({ size, sides }: { size: number; sides: Record<Side, Side[]> }) {
  const [turn, setTurn] = useState(-32)
  const [tilt, setTilt] = useState(-26)
  const [drag, setDrag] = useState<Drag | null>(null)

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ x: event.clientX, distance: 0 })
  }
  const onPointerMove = (event: PointerEvent) => {
    if (!drag) return
    const moved = event.clientX - drag.x
    setTurn(turn + moved * DEGREES_PER_PIXEL)
    setDrag({ x: event.clientX, distance: drag.distance + Math.abs(moved) })
  }
  const onPointerUp = () => {
    if (drag && drag.distance < TAP) setTilt(-tilt)
    setDrag(null)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft') setTurn(turn - KEY_TURN)
    else if (event.key === 'ArrowRight') setTurn(turn + KEY_TURN)
    else if (event.key === 'Enter' || event.key === ' ') setTilt(-tilt)
    else return
    event.preventDefault()
  }

  return (
    <div
      className="cube-scene"
      tabIndex={0}
      role="application"
      aria-label="The scrambled cube. Drag sideways or use the arrow keys to turn it, tap to see the bottom."
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => setDrag(null)}
      onKeyDown={onKeyDown}
    >
      <div
        className={drag ? 'cube cube--dragged' : 'cube'}
        style={{ transform: `rotateX(${tilt}deg) rotateY(${turn}deg)` }}
      >
        {(Object.keys(TURNED_TO) as Side[]).map((side) => (
          <div
            key={side}
            className="cube-side"
            style={{
              transform: `${TURNED_TO[side]} translateZ(75px)`,
              gridTemplateColumns: `repeat(${size}, 1fr)`,
              gap: 15 / size,
              padding: 18 / size,
            }}
          >
            {sides[side].map((sticker, index) => (
              <i key={index} className={`sticker--${sticker}`} style={{ borderRadius: 15 / size }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
