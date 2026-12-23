import { Fragment, useCallback, useRef } from 'react'
import { MEASURED_AT, useRefit } from './refit.ts'

const LARGEST = 210
/** From this width on there is something beside the heading, not under it. */
const WIDE = 900

interface FittedHeadingProps {
  lines: string[]
  /** Narrower than the column where the lines are too short to fill it. */
  maxWidth?: number
}

/** A heading in the size at which its longest line fills the column, unless it gets too high. */
export function FittedHeading({ lines, maxWidth = Infinity }: FittedHeadingProps) {
  const ref = useRef<HTMLHeadingElement>(null)
  const text = lines.join('\n')

  const fitColumn = useCallback(
    (heading: HTMLHeadingElement, column: HTMLElement) =>
      fit(heading, Math.min(column.clientWidth, maxWidth)),
    [maxWidth],
  )
  useRefit(ref, text, fitColumn)

  return (
    <h1 ref={ref} tabIndex={-1}>
      {lines.map((line, index) => (
        <Fragment key={index}>
          {index > 0 && ' '}
          <span className="heading-line">{line}</span>
        </Fragment>
      ))}
    </h1>
  )
}

function fit(heading: HTMLHeadingElement, width: number): void {
  heading.style.width = 'max-content'
  heading.style.fontSize = `${MEASURED_AT}px`
  const measured = heading.getBoundingClientRect()
  heading.style.width = ''
  if (measured.width === 0) return
  // The most of the window's height that it takes: under it, a cube needs room too.
  const share = window.innerWidth < WIDE ? 0.3 : 0.5
  const size = Math.min(
    LARGEST,
    (MEASURED_AT * width) / measured.width,
    (MEASURED_AT * share * window.innerHeight) / measured.height,
  )
  heading.style.fontSize = `${size}px`
}
