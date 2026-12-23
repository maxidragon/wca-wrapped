import { expect, test } from 'vitest'
import year from '../../fixtures/year.json'
import { WrappedResponse } from '../wrapped/format.ts'
import { placeLabels, planTrip, type Stop } from './trip.ts'

const SIZE = { width: 360, height: 420 }
const { competitions } = WrappedResponse.parse(year).wrapped

function visits(...places: [lon: number | null, lat: number | null][]) {
  return places.map(([lon, lat]) => ({ ...competitions[0], lon, lat }))
}

function plan(...places: [lon: number | null, lat: number | null][]) {
  return planTrip(visits(...places), SIZE)!
}

test('fits every stop into the map', () => {
  const { stops } = planTrip(competitions, SIZE)!
  expect(stops).toHaveLength(competitions.length)
  for (const { x, y } of stops) {
    expect(x).toBeGreaterThanOrEqual(33.9)
    expect(x).toBeLessThanOrEqual(326.1)
    expect(y).toBeGreaterThanOrEqual(19.9)
    expect(y).toBeLessThanOrEqual(374.1)
  }
})

test('puts north up and east to the right', () => {
  const [start, end] = plan([10, 40], [20, 50]).stops
  expect(end.x).toBeGreaterThan(start.x)
  expect(end.y).toBeLessThan(start.y)
})

test('goes over the date line, not around the world', () => {
  const [auckland, fiji, honolulu] = plan([174.8, -36.8], [178.4, -18.1], [-157.9, 21.3]).stops
  expect(auckland.x).toBeLessThan(fiji.x)
  expect(fiji.x).toBeLessThan(honolulu.x)
})

test('shows the surroundings of a single place', () => {
  const { stops, scale } = plan([21, 52], [21, 52])
  expect(stops.map(({ x, along }) => [x, along])).toEqual([
    [180, 0],
    [180, 0],
  ])
  expect(scale.y).toBe(90)
})

test('measures how far along the route a stop is', () => {
  expect(plan([0, 0], [10, 0], [40, 0]).stops.map(({ along }) => along)).toEqual([
    0,
    expect.closeTo(0.25),
    expect.closeTo(1),
  ])
})

test('leaves out a competition held in many places', () => {
  expect(plan([null, null], [21, 52]).stops).toHaveLength(1)
  expect(planTrip(visits([null, null]), SIZE)).toBeNull()
})

test('draws nothing when the sentences leave no height for a map', () => {
  expect(planTrip(competitions, { width: 667, height: 64 })).toBeNull()
  expect(planTrip(competitions, { width: 667, height: 110 })!.scale.y).toBeGreaterThan(0)
})

function stop(city: string, x: number, y: number, isNew = true): Stop {
  return { city, x, y, isNew, along: 0 }
}

test('names the new places first, and none on top of another', () => {
  const stops = [
    stop('Gdynia', 110, 105, false),
    stop('Olsztyn', 100, 100),
    stop('Lublin', 200, 200),
    stop('Kielce', 200, 300, false),
  ]
  expect(placeLabels(stops, 360).map(({ text }) => text)).toEqual([
    'Olsztyn',
    'Lublin',
    'Kielce',
  ])
})

test('keeps a name at the edge inside the map', () => {
  const [left, right] = placeLabels([stop('Olsztyn', 5, 50), stop('Leipzig', 355, 200)], 360)
  expect(left.x).toBeGreaterThan(35)
  expect(right.x).toBeLessThan(325)
})
