import type { CSSProperties } from 'react'
import './big-value.css'

/** One result as wide as there is room for. */
export function BigValue({ value }: { value: string }) {
  return (
    <b
      className="big-value"
      aria-hidden="true"
      style={{ '--characters': value.length } as CSSProperties}
    >
      {value}
    </b>
  )
}
