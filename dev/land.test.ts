import { expect, test } from 'vitest'
import { countries } from './land.ts'

const land = countries()

function outline(iso2: string) {
  return land.find((country) => country.iso2 === iso2)
}

test('has the countries the WCA has, Kosovo among them', () => {
  for (const iso2 of ['PL', 'NO', 'FR', 'TW', 'SG', 'XK']) {
    expect(outline(iso2)?.path, iso2).toMatch(/^M/)
  }
})

test('leaves out Antarctica, which has no outline on a flat map', () => {
  expect(outline('AQ')).toBeUndefined()
})

test('draws Russia in one piece across the date line', () => {
  const [west, , east] = outline('RU')!.box
  expect(west).toBeLessThan(-180)
  expect(east).toBeGreaterThan(180)
})

test('has no line across the whole map', () => {
  for (const { iso2, path } of land) {
    const steps = path.match(/l[^zM]*/g)?.flatMap((line) => line.slice(1).split(' ').map(Number))
    expect(Math.max(0, ...(steps ?? []).map(Math.abs)), String(iso2)).toBeLessThan(9000)
  }
})
