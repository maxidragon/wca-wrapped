import type { CSSProperties } from 'react'
import './round-tiles.css'

interface RoundTilesProps {
  rounds: number
  lost: number
}

/** One tile per round, the lost ones first: the data doesn't say in what order they came. */
export function RoundTiles({ rounds, lost }: RoundTilesProps) {
  const style = { '--tiles': Math.ceil(Math.sqrt(rounds * SHAPE)), '--rounds': rounds }
  return (
    <div className="round-tiles" aria-hidden="true" style={style as CSSProperties}>
      {Array.from({ length: rounds }, (_, index) => (
        <i
          key={index}
          className={index < lost ? 'round-lost' : 'round-not-lost'}
          style={{ '--order': index } as CSSProperties}
        />
      ))}
    </div>
  )
}

/** The width of the block of tiles against its height. */
const SHAPE = 1.2
