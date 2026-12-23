export type Side = 'U' | 'D' | 'F' | 'B' | 'R' | 'L'

type Vector = [number, number, number]

const SIDES: Record<Side, Vector> = {
  U: [0, 1, 0],
  D: [0, -1, 0],
  F: [0, 0, 1],
  B: [0, 0, -1],
  R: [1, 0, 0],
  L: [-1, 0, 0],
}

/** Where a sticker is on its side, looking straight at it: how far right, how far down. */
const VIEWS: Record<Side, (position: Vector) => [number, number]> = {
  U: ([x, , z]) => [x, z],
  D: ([x, , z]) => [x, -z],
  F: ([x, y]) => [x, -y],
  B: ([x, y]) => [-x, -y],
  R: ([, y, z]) => [-z, -y],
  L: ([, y, z]) => [z, -y],
}

interface Sticker {
  side: Side
  position: Vector
  normal: Vector
}

/**
 * The colours of a cube of `size` layers after a scramble, named by the side they are on when it
 * is solved: nine or so for each side, left to right and down. Null when a move is not one of a cube.
 */
export function facelets(size: number, scramble: string): Record<Side, Side[]> | null {
  let stickers = solved(size)
  for (const text of scramble.trim().split(/\s+/)) {
    const move = readMove(text, size)
    if (!move) return null
    for (let turn = 0; turn < move.turns; turn++) {
      stickers = stickers.map((sticker) =>
        isMoved(sticker, move)
          ? {
              ...sticker,
              position: rotate(sticker.position, move),
              normal: rotate(sticker.normal, move),
            }
          : sticker,
      )
    }
  }

  const sides: Record<Side, Side[]> = { U: [], D: [], F: [], B: [], R: [], L: [] }
  for (const { side, position, normal } of stickers) {
    const seenOn = sideFacing(normal)
    const [right, down] = VIEWS[seenOn](position).map((value) => (value + size - 1) / 2)
    sides[seenOn][down * size + right] = side
  }
  return sides
}

/** Layers are two apart, so that the middle of the cube is at zero for even sizes too. */
function solved(size: number): Sticker[] {
  const layers = Array.from({ length: size }, (_, index) => 2 * index - (size - 1))
  return (Object.keys(SIDES) as Side[]).flatMap((side) => {
    const normal = SIDES[side]
    const axis = axisOf(normal)
    return layers.flatMap((a) =>
      layers.map((b): Sticker => {
        const position: Vector = [0, 0, 0]
        position[axis] = normal[axis] * (size - 1)
        position[(axis + 1) % 3] = a
        position[(axis + 2) % 3] = b
        return { side, position, normal }
      }),
    )
  })
}

interface Move {
  axis: number
  /** Which way the side being turned faces along the axis. */
  sign: number
  /** Layers from here outwards turn. */
  innermost: number
  /** Quarter turns clockwise. */
  turns: number
}

const MOVE = /^(\d*)([UDFBRL])(w?)(['2]?)$/
const ROTATION = /^([xyz])(['2]?)$/
/** Turning the whole cube goes the way of one of its sides. */
const ROTATION_SIDE: Record<string, Side> = { x: 'R', y: 'U', z: 'F' }

function readMove(text: string, size: number): Move | null {
  const rotation = ROTATION.exec(text)
  if (rotation) return move(ROTATION_SIDE[rotation[1]], size, rotation[2], size)
  const parts = MOVE.exec(text)
  if (!parts) return null
  const [, depth, side, wide, suffix] = parts
  const width = wide === '' ? 1 : Number(depth || 2)
  return move(side as Side, width, suffix, size)
}

function move(side: Side, width: number, suffix: string, size: number): Move {
  const axis = axisOf(SIDES[side])
  return {
    axis,
    sign: SIDES[side][axis],
    innermost: size - 1 - 2 * (width - 1),
    turns: suffix === '2' ? 2 : suffix === "'" ? 3 : 1,
  }
}

function isMoved({ position }: Sticker, { axis, sign, innermost }: Move): boolean {
  return position[axis] * sign >= innermost
}

/** A quarter turn clockwise, looking at the side from outside. */
function rotate(vector: Vector, { axis, sign }: Move): Vector {
  const next = (axis + 1) % 3
  const last = (axis + 2) % 3
  const turned: Vector = [...vector]
  turned[next] = sign * vector[last]
  turned[last] = -sign * vector[next]
  return turned
}

function axisOf(normal: Vector): number {
  return normal.findIndex((value) => value !== 0)
}

function sideFacing(normal: Vector): Side {
  const axis = axisOf(normal)
  const side = (Object.keys(SIDES) as Side[]).find((name) => SIDES[name][axis] === normal[axis])
  if (!side) throw new Error('A sticker faces no side of the cube.')
  return side
}
