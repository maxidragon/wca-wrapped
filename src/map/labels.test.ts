import { expect, test } from 'vitest'
import { placeLabels, type Label } from './labels.ts'
import type { Stop } from './trip.ts'

const SIZE = { width: 360, height: 420 }

function stop(city: string, x: number, y: number, isNew = true): Stop {
  return { city, x, y, isNew, along: 0 }
}

function names(labels: Label[]): string[] {
  return labels.map(({ text }) => text)
}

/** Generous to neither side: capitals are about this wide and high at 17px. */
function touch(a: Label, b: Label): boolean {
  const reach = ((a.text.length + b.text.length) * 9) / 2
  return Math.abs(a.x - b.x) < reach && Math.abs(a.y - b.y) < 17
}

test('puts a name below its square when there is room', () => {
  const [label] = placeLabels([stop('Lublin', 200, 200)], SIZE)
  expect(label).toMatchObject({ x: 200, line: null })
  expect(label.y).toBeGreaterThan(200)
})

test('names every new place, however close they are', () => {
  const stops = [
    stop('Olsztyn', 180, 200),
    stop('Ostróda', 168, 206),
    stop('Szczytno', 194, 208),
    stop('Mrągowo', 196, 192),
    stop('Giżycko', 182, 184),
    stop('Nidzica', 176, 218),
    stop('Iława', 164, 194),
  ]
  const labels = placeLabels(stops, SIZE)
  expect(names(labels).sort()).toEqual(stops.map(({ city }) => city).sort())
  for (const [index, label] of labels.entries()) {
    expect(labels.slice(0, index).filter((other) => touch(label, other))).toEqual([])
  }
})

test('draws a line from the square to a name that had to go further away', () => {
  const crowd = [stop('Kielce', 180, 170, false), stop('Radom', 180, 230, false)]
  const beside = [stop('Lublin', 150, 200, false), stop('Tarnów', 210, 200, false)]
  const labels = placeLabels([...crowd, ...beside, stop('Olsztyn', 180, 200)], SIZE)
  expect(labels[0]).toMatchObject({ text: 'Olsztyn', line: { x1: 180, y1: 200 } })
})

test('gives the room to the new places first', () => {
  const stops = [stop('Gdynia', 100, 100, false), stop('Olsztyn', 100, 100)]
  const [first, second] = placeLabels(stops, SIZE)
  expect(first).toMatchObject({ text: 'Olsztyn', x: 100 })
  expect(first.y).toBeGreaterThan(100)
  expect(second.y).toBeLessThan(100)
})

test('names a place once, however often somebody went there', () => {
  const stops = [stop('Gdynia', 100, 100), stop('Gdynia', 104, 100, false)]
  expect(names(placeLabels(stops, SIZE))).toEqual(['Gdynia'])
})

test('keeps a name at the edge inside the map', () => {
  const [left, right, bottom] = placeLabels(
    [stop('Olsztyn', 5, 50), stop('Leipzig', 355, 200), stop('Lublin', 200, 410)],
    SIZE,
  )
  expect(left.x).toBeGreaterThan(35)
  expect(right.x).toBeLessThan(325)
  expect(bottom.y).toBeLessThan(410)
})
