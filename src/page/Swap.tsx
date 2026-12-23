import type { CSSProperties } from 'react'
import './swap.css'

/** A large value, and the value that takes its place at the next stop. */
export function Swap({ before, after }: { before: string; after: string }) {
  const characters = Math.max(before.length, after.length)
  return (
    <div className="swap" style={{ '--characters': characters } as CSSProperties}>
      <b>{before}</b>
      <b>{after}</b>
    </div>
  )
}
