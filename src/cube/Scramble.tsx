import { CubeView } from './CubeView.tsx'
import { facelets } from './facelets.ts'
import { cubeSize, otherPuzzle } from './puzzles.ts'
import { TwistyView } from './TwistyView.tsx'
import './cube.css'

/** From this many characters on, a scramble in the large size would fill the window. */
const LONG = 120

/** A scramble and, for a puzzle that can be drawn, what it does to it. */
export function Scramble({ event, scramble }: { event: string; scramble: string }) {
  return (
    <>
      <ScrambledPuzzle event={event} scramble={scramble} />
      <p className={scramble.length < LONG ? 'scramble' : 'scramble scramble--long'}>{scramble}</p>
    </>
  )
}

function ScrambledPuzzle({ event, scramble }: { event: string; scramble: string }) {
  const size = cubeSize(event)
  if (size !== null) {
    const sides = facelets(size, scramble)
    return sides && <CubeView size={size} sides={sides} />
  }
  const puzzle = otherPuzzle(event)
  return puzzle && <TwistyView puzzle={puzzle} scramble={scramble} />
}
