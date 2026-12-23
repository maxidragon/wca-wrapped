import { useRef, type CSSProperties, type ReactNode } from 'react'
import { beatAttributes, useStep, type Beat } from '../timer/beat.ts'
import type { FaceColor } from './Face.tsx'
import { StageStep } from './stage.ts'
import './intro.css'

export interface IntroBeat extends Beat {
  /** One sentence, in the size of a heading. */
  text: string
  note?: string
}

interface IntroProps {
  color: FaceColor
  beats: IntroBeat[]
  /** What moves to show the sentences. Its styles follow `data-step` of the stage. A picture hides
   * itself from screen readers. */
  children?: ReactNode
}

/** The way into a part: one window for each sentence, all of them on a stage that stands still. */
export function Intro({ color, beats, children }: IntroProps) {
  const ref = useRef<HTMLElement>(null)
  const step = useStep(ref, beats.length)
  return (
    <section
      ref={ref}
      className={`intro face--${color}`}
      style={{ height: `${beats.length * 100}svh` }}
    >
      {beats.map((beat, index) => (
        <div
          key={index}
          className="intro-stop"
          style={{ top: `${index * 100}svh` }}
          {...beatAttributes(beat)}
        />
      ))}
      <div className="stage" data-step={step}>
        <div className="face-column">
          <div className="sentences">
            {beats.map((beat, index) => (
              <Sentence key={index} beat={beat} shown={index === step} />
            ))}
          </div>
          {children && (
            <div className="prop">
              <StageStep value={step}>{children}</StageStep>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function Sentence({ beat, shown }: { beat: IntroBeat; shown: boolean }) {
  const words = beat.text.split(' ')
  return (
    <p className={shown ? 'sentence sentence--shown' : 'sentence'}>
      {words.map((word, index) => (
        <span key={index}>
          <span className="word" style={{ '--order': index } as CSSProperties}>
            {word}
          </span>{' '}
        </span>
      ))}
      {beat.note !== undefined && (
        <small style={{ '--order': words.length + 2 } as CSSProperties}>{beat.note}</small>
      )}
    </p>
  )
}
