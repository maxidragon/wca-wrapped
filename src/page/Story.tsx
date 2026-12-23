import { useRef, type CSSProperties, type ReactNode } from 'react'
import { beatAttributes, useStep, type Beat } from '../timer/beat.ts'
import { EventIcon } from './EventIcon.tsx'
import type { FaceColor } from './Face.tsx'
import { useRefit } from './refit.ts'
import { StageStep } from './stage.ts'
import './story.css'

export interface StoryBeat extends Beat {
  /** A sentence or two, as large as the room they have. */
  text: string
  note?: string
  /** The event that the text brings up, whose icon stands above it. */
  event?: string
}

/** Sentences that share one picture. */
export interface Scene {
  beats: StoryBeat[]
  /**
   * Follows the sentences of its scene through `useStageStep`, or `data-step` in its styles. It
   * hides itself from screen readers, unless it says more than the words do. Without one, the words
   * have the whole window.
   */
  picture?: ReactNode
  /** The picture is as high as it needs to be and leaves the rest to the words. */
  snug?: boolean
}

interface StoryProps {
  color: FaceColor
  scenes: Scene[]
}

/** A part told one sentence at a time: a window for each, all of them on a stage that stands still. */
export function Story({ color, scenes }: StoryProps) {
  const ref = useRef<HTMLElement>(null)
  const beats = scenes.flatMap((scene) => scene.beats)
  const step = useStep(ref, beats.length)
  return (
    <section
      ref={ref}
      className={`story face--${color}`}
      style={{ height: `${beats.length * 100}svh` }}
    >
      {beats.map((beat, index) => (
        <div
          key={index}
          className="story-stop"
          style={{ top: `${index * 100}svh` }}
          {...beatAttributes(beat)}
        />
      ))}
      <div className="stage">
        {scenes.map((scene, index) => {
          const first = scenes.slice(0, index).reduce((sum, { beats }) => sum + beats.length, 0)
          return <SceneView key={index} scene={scene} step={step - first} opens={index === 0} />
        })}
      </div>
    </section>
  )
}

interface SceneViewProps {
  scene: Scene
  /** Counted from the first sentence of the scene, so outside of its range before and after it. */
  step: number
  /** The first sentence is the heading of the part. */
  opens: boolean
}

function SceneView({ scene: { beats, picture, snug = false }, step, opens }: SceneViewProps) {
  // A scene that is over keeps its last picture while it fades.
  const own = Math.max(-1, Math.min(step, beats.length - 1))
  const classes = ['scene', own === step && step >= 0 && 'scene--shown', snug && 'scene--snug']
  return (
    <div className={classes.filter(Boolean).join(' ')} data-step={own}>
      <div className="words">
        {beats.map((beat, index) => (
          <Sentence key={index} beat={beat} shown={index === step} heading={opens && index === 0} />
        ))}
      </div>
      {picture !== undefined && (
        <div className="prop">
          <StageStep value={own}>{picture}</StageStep>
        </div>
      )}
    </div>
  )
}

/** Words that the next one waits for after the end of a sentence. */
const PAUSE = 9
const SMALLEST = 26
const LARGEST = 230
/** The largest type against the width it has, or a short sentence would shout. */
const LARGEST_SHARE = 0.4

interface SentenceProps {
  beat: StoryBeat
  shown: boolean
  heading: boolean
}

function Sentence({ beat: { text, note, event }, shown, heading }: SentenceProps) {
  const ref = useRef<HTMLDivElement>(null)
  useRefit(ref, text, fit)
  const words = text.split(' ')
  const orders = words.map(
    (_, index) => index + PAUSE * words.slice(0, index).filter((word) => /[.?!…]$/.test(word)).length,
  )
  const Text = heading ? 'h2' : 'p'
  return (
    <div ref={ref} className={shown ? 'sentence sentence--shown' : 'sentence'}>
      {event !== undefined && <EventIcon event={event} />}
      <Text>
        {words.map((word, index) => (
          <span key={index}>
            <span className="word" style={{ '--order': orders[index] } as CSSProperties}>
              {word}
            </span>{' '}
          </span>
        ))}
      </Text>
      {note !== undefined && (
        <small style={{ '--order': orders[words.length - 1] + PAUSE } as CSSProperties}>{note}</small>
      )}
    </div>
  )
}

/** The largest type in which the sentence fits in the box with its icon and note. */
function fit(sentence: HTMLElement, box: HTMLElement): void {
  const { clientWidth: width, clientHeight: height } = box
  if (width === 0 || height === 0) return
  const fits = (size: number) => {
    sentence.style.setProperty('--size', `${size}px`)
    return sentence.offsetHeight <= height && sentence.scrollWidth <= width
  }
  let size = SMALLEST
  let tooLarge = Math.ceil(Math.min(LARGEST, width * LARGEST_SHARE)) + 1
  while (tooLarge - size > 1) {
    const middle = Math.floor((size + tooLarge) / 2)
    if (fits(middle)) size = middle
    else tooLarge = middle
  }
  fits(size)
}
