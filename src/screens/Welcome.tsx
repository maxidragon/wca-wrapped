import type { ReactNode } from 'react'
import { CubeFace } from '../page/CubeFace.tsx'
import { Face } from '../page/Face.tsx'
import type { Beat } from '../timer/beat.ts'
import './welcome.css'

interface WelcomeProps {
  heading: ReactNode
  lead: string
  /** Who is on the cube, or null before anybody has signed in. */
  person: { id: string | null; name: string } | null
  beat: Beat
  /** What the reader can do here. */
  children: ReactNode
}

/** The first page, before a year is open: some words, a cube and a button. */
export function Welcome({ heading, lead, person, beat, children }: WelcomeProps) {
  return (
    <Face color="yellow" beat={beat}>
      <div className="welcome">
        <div className="welcome-hello">
          {heading}
          <p className="lead">{lead}</p>
        </div>
        <CubeFace person={person} />
        <div className="welcome-actions">{children}</div>
      </div>
    </Face>
  )
}
