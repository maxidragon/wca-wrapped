import { useEffect, useState } from 'react'

/** What goes on from one screen to the next. */
type Lasting = 'wait' | 'cube'

/** When each began, by `performance.now()`, as long as it is on the screen. */
const starts = new Map<Lasting, number>()

/**
 * When something on the screen began. A screen that takes over from another one with the same thing
 * goes on with it, so that it does not start again.
 */
export function useStart(of: Lasting): number {
  const [since] = useState(() => starts.get(of) ?? performance.now())
  useEffect(() => {
    starts.set(of, since)
    return () => void starts.delete(of)
  }, [of, since])
  return since
}
