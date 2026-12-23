import type { ReactNode } from 'react'
import { beatAttributes, type Beat } from '../timer/beat.ts'
import { useReveal } from './reveal.ts'
import './face.css'

/** The six colours of a cube. */
export type FaceColor = 'white' | 'yellow' | 'green' | 'blue' | 'red' | 'orange'

interface FaceProps {
  color: FaceColor
  /** Null while nothing is there to read yet. */
  beat: Beat | null
  children: ReactNode
}

/** One part of a page, at least as tall as the window. What `.face-end` marks stands at its foot. */
export function Face({ color, beat, children }: FaceProps) {
  return (
    <section className={`face face--${color}`} {...(beat && beatAttributes(beat))}>
      <div className="face-column">{children}</div>
    </section>
  )
}

/** What comes up when the reader gets to it. */
export function Reveal({ children, end = false }: { children: ReactNode; end?: boolean }) {
  const [ref, unseen] = useReveal<HTMLDivElement>()
  return (
    <div ref={ref} className={`reveal ${end ? 'face-end' : ''} ${unseen}`}>
      {children}
    </div>
  )
}
