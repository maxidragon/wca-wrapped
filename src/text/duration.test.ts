import { expect, it } from 'vitest'
import { duration } from './duration.ts'

it('shows hours only when there are some, and carries a rounded second over', () => {
  expect(duration(17_314)).toBe('2:53')
  expect(duration(359_960)).toBe('1:00:00')
  expect(duration(534_442)).toBe('1:29:04')
})
