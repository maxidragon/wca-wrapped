import { expect, it } from 'vitest'
import { mainland } from './mainland.ts'

const LARGE = 'M0 0l100 0 0 100 -100 0z'
const NEAR = 'M110 10l10 0 0 10 -10 0z'
const FAR = 'M500 500l20 0 0 20 -20 0z'

it('keeps the islands around the largest piece and leaves out what is far away', () => {
  expect(mainland(FAR + NEAR + LARGE)).toEqual({ path: LARGE + NEAR, box: [0, 0, 120, 100] })
})

it('has nothing to draw for a country without an outline', () => {
  expect(mainland('')).toBeNull()
})
