import './round-tiles.css'

interface RoundTilesProps {
  rounds: number
  lost: number
}

/** One tile per round, the lost ones first: the data doesn't say in what order they came. */
export function RoundTiles({ rounds, lost }: RoundTilesProps) {
  return (
    <div className={rounds > MANY ? 'round-tiles round-tiles--many' : 'round-tiles'} aria-hidden>
      {Array.from({ length: rounds }, (_, index) => (
        <i key={index} className={index < lost ? undefined : 'round-not-lost'} />
      ))}
    </div>
  )
}

/** More tiles than this need to be smaller to fit on a phone. */
const MANY = 40
