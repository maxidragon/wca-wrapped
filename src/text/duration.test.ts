import { expect, it } from 'vitest'
import { duration, durationInWords } from './duration.ts'

it('shows hours only when there are some, and carries a rounded second over', () => {
  expect(duration(17_314)).toBe('2:53')
  expect(duration(359_960)).toBe('1:00:00')
  expect(duration(534_442)).toBe('1:29:04')
})

it.each([
  [534_442, '1 hour and 29 minutes'],
  [366_000, '1 hour and 1 minute'],
  [720_000, '2 hours'],
  [60_000, '10 minutes'],
  [600_000, '1 hour and 40 minutes'],
  [359_960, '1 hour'],
  [2_900, null],
])('says %i centiseconds in words', (centiseconds, words) => {
  expect(durationInWords(centiseconds)?.replaceAll('\u00a0', ' ') ?? null).toBe(words)
})
