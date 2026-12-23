import { expect, it } from 'vitest'
import { formatGap, formatLimit, formatResult, timerDigits } from './result.ts'

it.each([
  ['333', 'single', 597, '5.97'],
  ['222', 'single', 60, '0.60'],
  ['444', 'average', 6005, '1:00.05'],
  ['777', 'average', 13_207, '2:12.07'],
  ['555bf', 'single', 65_400, '10:54'],
  ['333fm', 'single', 24, '24'],
  ['333fm', 'average', 2433, '24.33'],
  ['333mbf', 'single', 890_291_001, '11/12 48:30'],
  ['333mbf', 'single', 979_999_900, '2/2'],
  ['333', 'single', -1, 'DNF'],
  ['333', 'single', -2, 'DNS'],
] as const)('writes %s %s %i as %s', (event, type, value, text) => {
  expect(formatResult(event, type, value)).toBe(text)
})

it('writes limits and gaps in the unit of the event', () => {
  expect(formatLimit(600)).toBe('6 seconds')
  expect(formatLimit(12_000)).toBe('2:00')
  expect(formatGap('333', 6)).toEqual({ value: '0.06', unit: 'seconds' })
  expect(formatGap('555bf', 7206)).toEqual({ value: '1:12.06', unit: 'minutes' })
  expect(formatGap('333fm', 33)).toEqual({ value: '0.33', unit: 'moves' })
})

it('writes a DNF in letters a timer can show', () => {
  expect(timerDigits(-1)).toBe('dnF')
})
