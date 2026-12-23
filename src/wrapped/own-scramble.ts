import { useEffect, useState } from 'react'
import { fetchWcif } from '../wca/wcif.ts'
import type { Wrapped } from './format.ts'
import { ownScramble, type OwnScramble } from './scramble-group.ts'

export interface OwnScrambleSearch {
  looking: boolean
  /** The competition could not be read, which says nothing about whether it lists the groups. */
  failed: boolean
  /** Null while looking, when it cannot be told, and when nothing had to be looked up. */
  found: OwnScramble | null
}

/** Looks up which scramble of a round with several was the person's. */
export function useOwnScramble({ best, competitions, person }: Wrapped): OwnScrambleSearch {
  const several = best !== null && best.scrambles.length > 1
  const [search, setSearch] = useState<OwnScrambleSearch>({
    looking: several,
    failed: false,
    found: null,
  })
  const competitionId = several ? competitions[best.competition].id : null

  useEffect(() => {
    if (best === null || competitionId === null) return
    const controller = new AbortController()
    fetchWcif(competitionId, controller.signal)
      .then((wcif) => ownScramble(best, person.id, wcif))
      .then(
        (found) => setSearch({ looking: false, failed: false, found }),
        (error: unknown) => {
          if (controller.signal.aborted) return
          // The page is whole without it, and says that it could not look.
          console.error(error)
          setSearch({ looking: false, failed: true, found: null })
        },
      )
    return () => controller.abort()
  }, [best, competitionId, person.id])

  return search
}
