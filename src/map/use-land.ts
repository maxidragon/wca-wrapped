import { useEffect, useState } from 'react'
import type { Land } from './land.ts'

/** The outlines are most of the app's weight, so they come after the page, and it can do without. */
export function useLand(): Land[] {
  const [land, setLand] = useState<Land[]>([])
  useEffect(() => {
    let current = true
    import('virtual:land').then(
      (module) => {
        if (current) setLand(module.default)
      },
      (error: unknown) => console.error(error),
    )
    return () => {
      current = false
    }
  }, [])
  return land
}
