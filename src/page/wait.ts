import { useEffect, useState } from 'react'

/** When the wait on the screen now began, by `performance.now()`, or null when nothing waits. */
let waitingSince: number | null = null

/**
 * When the reader began to wait. A screen that takes over from another waiting one goes on with its
 * wait, so that nothing on it starts again.
 */
export function useWaitStart(): number {
  const [since] = useState(() => waitingSince ?? performance.now())
  useEffect(() => {
    waitingSince = since
    return () => {
      waitingSince = null
    }
  }, [since])
  return since
}
