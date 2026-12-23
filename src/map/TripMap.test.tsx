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

it('draws each country once when the map is wider than the world', async () => {
  layOut(400, 1000)
  const around = [0, 120, -120, -60, -20].map((lon) => ({ ...competitions[0], lon, lat: 10 }))
  render(<TripMap competitions={around} newCountries={[]} />)
  const outlines = (await countries()).map((country) => country.getAttribute('d'))
  expect(outlines.length).toBeGreaterThan(100)
  expect(new Set(outlines).size).toBe(outlines.length)
})
