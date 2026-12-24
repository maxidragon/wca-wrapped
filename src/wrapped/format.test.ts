import { expect, it } from 'vitest'
import delegate from '../../fixtures/delegate.json'
import delegateOnly from '../../fixtures/delegate-only.json'
import firstCompetition from '../../fixtures/first-competition.json'
import year from '../../fixtures/year.json'
import { WrappedResponse } from './format.ts'

it.each(Object.entries({ year, delegate, delegateOnly, firstCompetition }))(
  'reads all of what wca_db sends: %s',
  (_, response) => {
    expect(WrappedResponse.parse(response).wrapped).toEqual(response.wrapped)
  },
)

it('reads the time of the export in UTC', () => {
  expect(WrappedResponse.parse(year).exported_at).toBe('2026-12-22T00:00:15Z')
  expect(WrappedResponse.parse({ ...year, exported_at: '2026-12-22T00:00:15Z' }).exported_at).toBe(
    '2026-12-22T00:00:15Z',
  )
  expect(WrappedResponse.safeParse({ ...year, exported_at: 'yesterday' }).success).toBe(false)
})

it('leaves out the name in the local script', () => {
  const { wrapped } = structuredClone(delegateOnly)
  wrapped.person.name = 'Nils Harrow (哈罗)'
  expect(WrappedResponse.parse({ exported_at: null, wrapped }).wrapped.person.name).toBe(
    'Nils Harrow',
  )
})

it('reads a year from before it told of organizing, rivals, shared podiums, records, solves and genders', () => {
  const added = [
    'organized',
    'rivals',
    'podium',
    'competitors',
    'own_records',
    'nationals',
    'gender',
  ]
  const older = JSON.stringify(year, (key, value) => (added.includes(key) ? undefined : value))
  const response = JSON.parse(older)
  // By itself, because the events and the totals have a field of the same name.
  delete response.wrapped.solves
  const { wrapped } = WrappedResponse.parse(response)
  expect(wrapped.organized).toBeNull()
  expect(wrapped.people).toMatchObject({ hardest: { gender: null }, rivals: [], podium: null })
  expect(wrapped.competitions[0].competitors).toBeNull()
  expect(wrapped.ranks.own_records).toEqual([])
  expect(wrapped.solves).toBeNull()
  expect(wrapped.nationals).toBeNull()
})
