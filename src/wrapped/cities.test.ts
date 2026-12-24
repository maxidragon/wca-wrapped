import { expect, it } from 'vitest'
import year from '../../fixtures/year.json'
import { favouriteCities } from './cities.ts'
import { WrappedResponse } from './format.ts'

const [stop] = WrappedResponse.parse(year).wrapped.competitions

function comps(...cities: [city: string, iso2: string][]) {
  return cities.map(([city, iso2]) => ({ ...stop, city, iso2 }))
}

it('finds the city with the most competitions', () => {
  const visited = comps(['Lyon', 'FR'], ['Ghent', 'BE'], ['Lyon', 'FR'])
  expect(favouriteCities(visited)).toEqual({ cities: ['Lyon'], count: 2 })
})

it('takes a city written with and without its accents for one', () => {
  const visited = comps(['Kraków', 'PL'], ['krakow', 'PL'], ['Lyon', 'FR'])
  expect(favouriteCities(visited)).toEqual({ cities: ['Kraków'], count: 2 })
})

it('tells cities of the same name in two countries apart', () => {
  expect(favouriteCities(comps(['Valencia', 'ES'], ['Valencia', 'VE']))).toBeNull()
})

it('names two cities that are level, and none of three', () => {
  const two = comps(['Lyon', 'FR'], ['Ghent', 'BE'], ['Lyon', 'FR'], ['Ghent', 'BE'])
  expect(favouriteCities(two)).toEqual({ cities: ['Lyon', 'Ghent'], count: 2 })
  const three = [...two, ...comps(['Brno', 'CZ'], ['Brno', 'CZ'])]
  expect(favouriteCities(three)).toBeNull()
})

it('leaves out competitions held in several cities', () => {
  const visited = comps(['Multiple cities', 'FR'], ['Multiple cities', 'FR'])
  expect(favouriteCities(visited.map((comp) => ({ ...comp, lat: null })))).toBeNull()
})
