import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { CubeView } from './CubeView.tsx'
import type { Side } from './facelets.ts'

const sides = Object.fromEntries(
  (['U', 'R', 'F', 'D', 'L', 'B'] as const).map((side) => [side, Array<Side>(4).fill(side)]),
) as Record<Side, Side[]>

it('turns the cube with the arrow keys and shows the bottom with Enter', () => {
  render(<CubeView size={2} sides={sides} />)
  const cube = screen.getByRole('application')
  const position = () => cube.innerHTML.match(/rotateX\([^)]*\) rotateY\([^)]*\)/)?.[0]
  const atFirst = position()
  expect(atFirst).toBeTruthy()

  fireEvent.keyDown(cube, { key: 'ArrowRight' })
  expect(position()).not.toBe(atFirst)
  fireEvent.keyDown(cube, { key: 'ArrowLeft' })
  expect(position()).toBe(atFirst)
  fireEvent.keyDown(cube, { key: 'Enter' })
  expect(position()).not.toBe(atFirst)
  // Anything else, Tab above all, stays with the browser.
  expect(fireEvent.keyDown(cube, { key: 'Tab' })).toBe(true)
})
