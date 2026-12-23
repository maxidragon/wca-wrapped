import { useEffect, useState } from 'react'
import { prefersStillness } from '../page/motion.ts'
import { layOut } from './segments.ts'

export function Digits({ value }: { value: string }) {
  const { segments, width } = layOut(value)
  return (
    <svg className="digits" viewBox={`-1 0 ${width + 5} 18`} aria-hidden="true">
      <g transform="skewX(-6) translate(2 0)">
        {segments.map(({ x, path, on }, index) => (
          <path key={index} d={path} transform={`translate(${x} 0)`} opacity={on ? 1 : 0.07} />
        ))}
      </g>
    </svg>
  )
}

const FRAME_MS = 38
const FRAMES = 9

/** Rolls through random digits before it stops at the value. Remount it to roll again. */
export function RollingDigits({ value }: { value: string }) {
  const [shown, setShown] = useState(value)

  useEffect(() => {
    if (prefersStillness()) return
    let frame = 0
    const timer = setInterval(() => {
      frame++
      if (frame > FRAMES) clearInterval(timer)
      setShown(frame > FRAMES ? value : withRandomDigits(value))
    }, FRAME_MS)
    return () => clearInterval(timer)
  }, [value])

  return <Digits value={shown} />
}

function withRandomDigits(value: string): string {
  return value.replace(/\d/g, () => String(Math.floor(Math.random() * 10)))
}
