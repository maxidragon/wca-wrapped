import { render, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import year from '../../fixtures/year.json'
import { WrappedResponse } from '../wrapped/format.ts'
import { TripMap } from './TripMap.tsx'

const { competitions } = WrappedResponse.parse(year).wrapped

/** The room that the map gets, which jsdom has no layout to tell. */
function layOut(width: number, height: number): void {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(height)
}

beforeEach(() => layOut(360, 420))

async function countries(): Promise<Element[]> {
  await waitFor(() => expect(document.querySelector('.trip-land')).not.toBeNull())
  return [...document.querySelectorAll('.trip-land')]
}

it('draws the way, a square for each competition and the countries under them', async () => {
  render(<TripMap competitions={competitions} newCountries={['DE']} />)
  expect(document.querySelectorAll('rect')).toHaveLength(competitions.length)
  expect(document.querySelector('.trip-route')?.getAttribute('d')?.split('L')).toHaveLength(
    competitions.length,
  )
  await countries()
  expect(document.querySelectorAll('.trip-land--new')).toHaveLength(1)
})

it('draws a new place over a later visit to it', () => {
  const [place] = competitions
  const visits = [
    { ...place, new_place: true },
    { ...place, new_place: false },
  ]
  render(<TripMap competitions={visits} newCountries={[]} />)
  const squares = [...document.querySelectorAll('rect')]
  expect(squares.map((square) => square.classList.contains('trip-new'))).toEqual([false, true])
})

/** Where each piece of land of a drawn country begins and ends, from west to east. */
function landSpans(country: Element): [number, number][] {
  const [scale, , , , left] = country.getAttribute('transform')!.match(/-?[\d.]+(e-?\d+)?/g)!.map(Number)
  const pieces = country.getAttribute('d')!.split('z').filter(Boolean)
  return pieces.map((piece) => {
    // One absolute point, then steps, so every other number is a step to the east.
    let at = 0
    const longitudes = piece
      .match(/-?\d+/g)!
      .filter((_, index) => index % 2 === 0)
      .map((step) => (at += Number(step)))
    return [left + Math.min(...longitudes) * scale, left + Math.max(...longitudes) * scale]
  })
}

it('draws the country under every stop when the map is wider than the world', async () => {
  layOut(1440, 400)
  const across = [
    { lat: 52, lon: 21 },
    { lat: 36, lon: 140 },
    { lat: -34, lon: 151 },
    { lat: 34, lon: -118 },
  ].map((place) => ({ ...competitions[0], ...place }))
  render(<TripMap competitions={across} newCountries={['PL', 'JP', 'AU', 'US']} />)
  await countries()
  const copies = [...document.querySelectorAll('.trip-land--new')].flatMap(landSpans)
  const stops = [...document.querySelectorAll('rect')].map(
    (stop) => Number(stop.getAttribute('x')) + Number(stop.getAttribute('width')) / 2,
  )
  expect(stops).toHaveLength(across.length)
  for (const x of stops) {
    expect(copies.some(([west, east]) => west <= x && x <= east)).toBe(true)
  }
})
