import { expect, it } from 'vitest'
import { facelets, type Side } from './facelets.ts'

function solvedSides(size: number): Record<Side, Side[]> {
  const side = (name: Side) => Array<Side>(size * size).fill(name)
  return { U: side('U'), D: side('D'), F: side('F'), B: side('B'), R: side('R'), L: side('L') }
}

/** Every `step`th sticker of a side, `count` of them. */
function pick(stickers: Side[] | undefined, start: number, step: number, count: number): string {
  return Array.from({ length: count }, (_, index) => stickers?.[start + index * step]).join('')
}

it('turns a side the way a cuber would', () => {
  const afterR = facelets(3, 'R')
  expect(pick(afterR?.F, 2, 3, 3)).toBe('DDD')
  expect(pick(afterR?.U, 2, 3, 3)).toBe('FFF')
  expect(pick(facelets(3, 'U')?.F, 0, 1, 3)).toBe('RRR')
  expect(pick(facelets(3, 'F')?.U, 6, 1, 3)).toBe('LLL')
})

it('turns the back, left and bottom sides clockwise from their own point of view', () => {
  expect(pick(facelets(3, 'D')?.F, 6, 1, 3)).toBe('LLL')
  expect(pick(facelets(3, 'L')?.F, 0, 3, 3)).toBe('UUU')
  expect(pick(facelets(3, 'B')?.U, 0, 1, 3)).toBe('RRR')
})

it('is solved again after six sexy moves', () => {
  expect(facelets(3, Array(6).fill("R U R' U'").join(' '))).toEqual(solvedSides(3))
  expect(facelets(3, "R U2 F' D R R' D' F U2 R'")).toEqual(solvedSides(3))
})

it('turns as many layers as the move says', () => {
  const wide = facelets(4, 'Rw')?.F
  expect(pick(wide, 0, 1, 4)).toBe('FFDD')
  expect(pick(facelets(6, '3Rw')?.F, 0, 1, 6)).toBe('FFFDDD')
  expect(pick(facelets(2, 'R')?.F, 0, 1, 2)).toBe('FD')
})

it('turns the whole cube, as the end of a blindfolded scramble does', () => {
  expect(facelets(4, "x y' z2 z2 y x'")).toEqual(solvedSides(4))
  expect(facelets(3, 'x')?.F).toEqual(solvedSides(3).D)
})

it('refuses a move it does not know', () => {
  expect(facelets(3, "R U R++ D--")).toBeNull()
})
