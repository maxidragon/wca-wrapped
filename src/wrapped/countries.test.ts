import { expect, it } from 'vitest'
import year from '../../fixtures/year.json'
import { countriesVisited, newCountries } from './countries.ts'
import { WrappedResponse } from './format.ts'

const { wrapped } = WrappedResponse.parse(year)
const [stop] = wrapped.competitions

function comps(...countries: [iso2: string, isNew: boolean][]) {
  return countries.map(([iso2, new_country]) => ({ ...stop, iso2, new_country }))
}

const codes = (competitions: { iso2: string }[]) => competitions.map(({ iso2 }) => iso2)

it('counts a country once however often the person was there', () => {
  expect(codes(countriesVisited(comps(['PL', false], ['CZ', false], ['PL', false])))).toEqual([
    'PL',
    'CZ',
  ])
})

it('takes a competition in several countries for none, but Kosovo for one', () => {
  const competitions = comps(['XE', true], ['XK', true])
  expect(codes(countriesVisited(competitions))).toEqual(['XK'])
  expect(codes(newCountries({ ...wrapped, competitions }))).toEqual(['XK'])
})

it('has no new countries in a first year', () => {
  const competitions = comps(['PL', false], ['LT', true])
  expect(codes(newCountries({ ...wrapped, competitions }))).toEqual(['LT'])
  expect(newCountries({ ...wrapped, competitions, first_year: true })).toEqual([])
})
