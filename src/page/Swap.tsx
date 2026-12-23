import type { CSSProperties } from 'react'
import './swap.css'

/** A large value and, where there is one, the value that takes its place at the next stop. */
export function Swap({ before, after }: { before: string; after?: string }) {
  const characters = Math.max(before.length, after?.length ?? 0)
  return (
    <div
      className={after === undefined ? 'swap swap--single' : 'swap'}
      style={{ '--characters': characters } as CSSProperties}
    >
      <b>{before}</b>
      {after !== undefined && <b>{after}</b>}
    </div>
  )
}
