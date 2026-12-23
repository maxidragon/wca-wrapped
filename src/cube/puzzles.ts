import type { PuzzleID } from 'cubing/twisty'

const CUBE_SIZES: Record<string, number> = {
  '222': 2,
  '333': 3,
  '333oh': 3,
  '333bf': 3,
  '444': 4,
  '444bf': 4,
  '555': 5,
  '555bf': 5,
  '666': 6,
  '777': 7,
}

/** How many layers the cube of an event has, or null when its puzzle is not a cube. */
export function cubeSize(event: string): number | null {
  return CUBE_SIZES[event] ?? null
}

const OTHER_PUZZLES: Record<string, PuzzleID> = {
  clock: 'clock',
  minx: 'megaminx',
  pyram: 'pyraminx',
  skewb: 'skewb',
  sq1: 'square1',
}

/** What cubing.js calls the puzzle of an event that is not solved on a cube, or null. */
export function otherPuzzle(event: string): PuzzleID | null {
  return OTHER_PUZZLES[event] ?? null
}
