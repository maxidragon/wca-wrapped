import { Fragment, useLayoutEffect, useRef } from 'react'

const MEASURED_AT = 100
const LARGEST = 210
/** The most of the window's height that the heading takes. */
const HEIGHT = 0.5
const FONT = `850 ${MEASURED_AT}px "Archivo Variable"`

interface FittedHeadingProps {
  lines: string[]
  /** Narrower than the column where the lines are too short to fill it. */
  maxWidth?: number
}

/** A heading in the size at which its longest line fills the column, unless it gets too high. */
export function FittedHeading({ lines, maxWidth = Infinity }: FittedHeadingProps) {
  const ref = useRef<HTMLHeadingElement>(null)
  const text = lines.join('\n')

  useLayoutEffect(() => {
    const heading = ref.current
    const column = heading?.parentElement
    if (!heading || !column) return

    let current = true
    const refit = () => {
      if (current) fit(heading, Math.min(column.clientWidth, maxWidth))
    }
    const observer = new ResizeObserver(refit)
    observer.observe(column)
    refit()
    // The size measured with the fallback font is wrong for this one.
    document.fonts.load(FONT, text).then(refit, () => {
      // Without the font, the size measured with the fallback is the right one.
    })
    return () => {
      current = false
      observer.disconnect()
    }
  }, [text, maxWidth])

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
  const size = Math.min(
    LARGEST,
    (MEASURED_AT * width) / measured.width,
    (MEASURED_AT * HEIGHT * window.innerHeight) / measured.height,
  )
  heading.style.fontSize = `${size}px`
}
