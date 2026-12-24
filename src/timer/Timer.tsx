import { useEffect, useState, type ReactNode } from 'react'
import { prefersStillness } from '../page/motion.ts'
import { beatElements, useCurrentBeat } from './beat.ts'
import { Digits, RollingDigits } from './Digits.tsx'
import './timer.css'

/**
 * Shows the number of the part that is being read, and its two pads move between the parts.
 * It has to come after the parts in the tree, because it reads them from the page.
 */
export function Timer() {
  const beat = useCurrentBeat()
  const color = beat?.color ?? null

  useEffect(() => {
    if (color !== null) setBrowserColor(color)
  }, [color])

  if (!beat) return null
  const moveBy = (step: number) => beatElements().at(beat.index + step)?.scrollIntoView()
  return (
    <Body
      label={beat.label}
      onBack={beat.index > 0 ? () => moveBy(-1) : null}
      onForward={beat.index < beat.count - 1 ? () => moveBy(1) : null}
    >
      <span className="visually-hidden">{beat.value}</span>
      <RollingDigits key={beat.value} value={beat.value} />
    </Body>
  )
}

/** Counts the seconds since a moment of `performance.now()`. */
export function RunningTimer({ label, since }: { label: string; since: number }) {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    if (prefersStillness()) return
    let frame = requestAnimationFrame(function tick(now) {
      setElapsed(Math.max(0, now - since))
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [since])

  return (
    <Body label={label} onBack={null} onForward={null}>
      <Digits value={(elapsed / 1000).toFixed(2)} />
    </Body>
  )
}

interface BodyProps {
  label: string
  /** Null at the end of the page. */
  onBack: (() => void) | null
  onForward: (() => void) | null
  children: ReactNode
}

function Body({ label, onBack, onForward, children }: BodyProps) {
  return (
    <div className="timer" role="group" aria-label="Move through the page">
      <Pad name="Back" arrow="M4 17l9-9 9 9" onPress={onBack} />
      <div className="timer-display">
        {children}
        <span className="timer-label">{label}</span>
      </div>
      <Pad name="Forward" arrow="M4 9l9 9 9-9" onPress={onForward} />
    </div>
  )
}

function Pad({ name, arrow, onPress }: { name: string; arrow: string; onPress: (() => void) | null }) {
  return (
    <button
      type="button"
      className="timer-pad"
      aria-label={name}
      disabled={onPress === null}
      onClick={() => onPress?.()}
    >
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
        <path d={arrow} fill="none" stroke="currentColor" strokeWidth="3.5" />
      </svg>
    </button>
  )
}

function setBrowserColor(color: string): void {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color)
}
