import { expect, it } from 'vitest'
import delegate from '../../fixtures/delegate.json'
import delegateOnly from '../../fixtures/delegate-only.json'
import firstCompetition from '../../fixtures/first-competition.json'
import year from '../../fixtures/year.json'
import { WrappedResponse } from './format.ts'

it.each(Object.entries({ year, delegate, delegateOnly, firstCompetition }))(
  'reads all of what wca_db sends: %s',
  (_, response) => {
    expect(WrappedResponse.parse(response)).toEqual(response)
  },
)

it('leaves out the name in the local script', () => {
  const { wrapped } = structuredClone(delegateOnly)
  wrapped.person.name = 'Nils Harrow (哈罗)'
  expect(WrappedResponse.parse({ exported_at: null, wrapped }).wrapped.person.name).toBe(
    'Nils Harrow',
  )
})
