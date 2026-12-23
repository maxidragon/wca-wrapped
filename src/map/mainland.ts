type Box = [west: number, north: number, east: number, south: number]

/** Land further from the largest piece than this share of its size is left out. */
const REACH = 0.5

/**
 * The largest piece of a country and the islands around it. With Guiana on the picture as well,
 * France would be two specks.
 */
export function mainland(path: string): { path: string; box: Box } | null {
  const pieces = path
    .split('z')
    .filter((piece) => piece !== '')
    .map((piece) => ({ path: `${piece}z`, box: boxOf(piece) }))
    .sort((a, b) => area(b.box) - area(a.box))
  const largest = pieces.at(0)
  if (!largest) return null
  const [west, north, east, south] = largest.box
  const reachX = (east - west) * REACH
  const reachY = (south - north) * REACH
  const near = pieces.filter(({ box }) => {
    const x = (box[0] + box[2]) / 2
    const y = (box[1] + box[3]) / 2
    return (
      x > west - reachX && x < east + reachX && y > north - reachY && y < south + reachY
    )
  })
  return {
    path: near.map((piece) => piece.path).join(''),
    box: [
      Math.min(...near.map(({ box }) => box[0])),
      Math.min(...near.map(({ box }) => box[1])),
      Math.max(...near.map(({ box }) => box[2])),
      Math.max(...near.map(({ box }) => box[3])),
    ],
  }
}

function area([west, north, east, south]: Box): number {
  return (east - west) * (south - north)
}

/** A piece starts at a point and goes on in relative steps. */
function boxOf(piece: string): Box {
  const [start, steps] = piece.slice(1).split('l')
  let [x, y] = start.split(' ').map(Number)
  const box: Box = [x, y, x, y]
  const moves = steps.split(' ').map(Number)
  for (let index = 0; index < moves.length; index += 2) {
    x += moves[index]
    y += moves[index + 1]
    box[0] = Math.min(box[0], x)
    box[1] = Math.min(box[1], y)
    box[2] = Math.max(box[2], x)
    box[3] = Math.max(box[3], y)
  }
  return box
}
