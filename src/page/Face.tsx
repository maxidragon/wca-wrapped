import type { ReactNode } from 'react'
import { beatAttributes, type Beat } from '../timer/beat.ts'
import './face.css'

/** The six colours of a cube. */
export type FaceColor = 'white' | 'yellow' | 'green' | 'blue' | 'red' | 'orange'

interface FaceProps {
  color: FaceColor
  /** Null while nothing is there to read yet. */
  beat: Beat | null
  children: ReactNode
}

/** One part of a page, at least as tall as the window. */
export function Face({ color, beat, children }: FaceProps) {
  return (
    <section className={`face face--${color}`} {...(beat && beatAttributes(beat))}>
      <div className="face-column">{children}</div>
    </section>
  )
}
