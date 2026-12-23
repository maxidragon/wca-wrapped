import { expect, it } from 'vitest'
import type { Wcif } from '../wca/wcif.ts'
import type { Wrapped } from './format.ts'
import { ownScramble } from './scramble-group.ts'

type BestSolve = NonNullable<Wrapped['best']>

const ME = '2017XMPL01'

const best: BestSolve = {
  competition: 0,
  event: '333',
  round: 1,
  final: false,
  value: 600,
  attempt: 2,
  attempts: [800, 600, 900, 850, 870],
  average: 840,
  place: 1,
  of: 4,
  scrambles: ['R U', 'F D'],
  field: null,
  solves: { total: 5, values: [800, 600, 900, 850, 870], marked: [1] },
  under: null,
  rolling: [],
}

interface Entry {
  id: string | null
  /** The numbers of the groups the person competed in, and judged in. */
  groups: number[]
  judged?: number[]
  second: number
}

/** A competition with one round of 3x3, whose groups start at the given times. */
function competition(starts: string[], entries: Entry[]): Wcif {
  return {
    formatVersion: '2.0',
    persons: entries.map(({ id, groups, judged = [] }, index) => ({
      name: `Person ${index + 1}`,
      wcaId: id,
      registrantId: index + 1,
      assignments: [
        ...judged.map((group) => ({ activityId: group, assignmentCode: 'staff-judge' })),
        ...groups.map((group) => ({ activityId: group, assignmentCode: 'competitor' })),
      ],
    })),
    events: [
      {
        rounds: [
          {
            id: '333-r1',
            results: entries.map(({ second }, index) => ({
              personId: index + 1,
              attempts: [{ value: 1000 }, { value: second }],
            })),
          },
        ],
      },
    ],
    schedule: {
      venues: [
        {
          rooms: [
            {
              activities: [
                {
                  childActivities: starts.map((time, index) => ({
                    id: index + 1,
                    activityCode: `333-r1-g${index + 1}`,
                    startTime: `2026-05-09T${time}:00Z`,
                  })),
                },
                // Another round, numbered from 1 as well.
                {
                  childActivities: [
                    { id: 90, activityCode: '333-r2-g1', startTime: '2026-05-09T15:00:00Z' },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  }
}

it('takes the scramble of the assigned group, and the times of that group alone', () => {
  const wcif = competition(
    ['09:00', '09:20'],
    [
      { id: '2015XMPA01', groups: [2], second: 550 },
      { id: ME, groups: [2], judged: [1], second: 600 },
      { id: '2015XMPB01', groups: [1], judged: [2], second: 500 },
      { id: '2015XMPC01', groups: [2], second: -1 },
      { id: null, groups: [2], second: 700 },
    ],
  )
  expect(ownScramble(best, ME, wcif)).toEqual({
    group: 2,
    scramble: 'F D',
    field: {
      place: 2,
      of: 3,
      ungrouped: 0,
      placeCertain: true,
      times: [
        { id: '2015XMPA01', name: 'Person 1', place: 1, value: 550 },
        { id: ME, name: 'Person 2', place: 2, value: 600 },
        { id: 'registrant-5', name: 'Person 5', place: 3, value: 700 },
      ],
    },
  })
})

it('puts groups that start together on one scramble when there are more groups than scrambles', () => {
  const wcif = competition(
    ['09:00', '09:00', '09:20', '09:20'],
    [
      { id: ME, groups: [3], second: 600 },
      { id: '2015XMPA01', groups: [4], second: 650 },
      { id: '2015XMPB01', groups: [2], second: 500 },
    ],
  )
  const own = ownScramble(best, ME, wcif)
  expect(own).toMatchObject({ group: 3, scramble: 'F D', field: { place: 1, of: 2 } })
})

it.each([
  ['faster', 590, false],
  ['slower', 610, true],
])('counts a %s person without a group, who could have had the scramble', (_, second, certain) => {
  const wcif = competition(
    ['09:00', '09:20'],
    [
      { id: ME, groups: [1], second: 600 },
      { id: '2015XMPA01', groups: [1], second: 650 },
      { id: '2015XMPB01', groups: [2], second: 500 },
      { id: '2015XMPD01', groups: [], second },
      { id: '2015XMPE01', groups: [], second: -1 },
    ],
  )
  expect(ownScramble(best, ME, wcif)?.field).toMatchObject({
    place: 1,
    of: 2,
    ungrouped: 1,
    placeCertain: certain,
  })
})

it('counts a result of somebody the competition does not list', () => {
  const wcif = competition(
    ['09:00', '09:20'],
    [
      { id: ME, groups: [1], second: 600 },
      { id: '2015XMPA01', groups: [1], second: 500 },
    ],
  )
  wcif.persons.pop()
  expect(ownScramble(best, ME, wcif)?.field).toMatchObject({
    of: 1,
    ungrouped: 1,
    placeCertain: false,
  })
})

it('keeps the own time first of equal ones', () => {
  const wcif = competition(
    ['09:00', '09:20'],
    [
      { id: '2015XMPA01', groups: [1], second: 600 },
      { id: ME, groups: [1], second: 600 },
    ],
  )
  expect(ownScramble(best, ME, wcif)?.field?.times.map(({ id, place }) => [id, place])).toEqual([
    [ME, 1],
    ['2015XMPA01', 1],
  ])
})

it('leaves out people between the neighbours and the ends', () => {
  const others = Array.from({ length: 9 }, (_, index) => ({
    id: `2015XMPA0${index + 1}`,
    groups: [1],
    second: 510 + index * 20,
  }))
  const wcif = competition(['09:00', '09:20'], [...others, { id: ME, groups: [1], second: 600 }])
  expect(ownScramble(best, ME, wcif)?.field?.times.map(({ place }) => place)).toEqual([
    1, 2, 3, 5, 6, 7, 10,
  ])
})

it('compares nobody when the results have another time for the solve', () => {
  const wcif = competition(['09:00', '09:20'], [{ id: ME, groups: [1], second: 610 }])
  expect(ownScramble(best, ME, wcif)).toEqual({ group: 1, scramble: 'R U', field: null })
})

it.each([
  ['the person has no group', ['09:00', '09:20'], []],
  ['the person has two groups', ['09:00', '09:20'], [1, 2]],
  ['neither groups nor start times match the scrambles', ['09:00', '09:20', '09:40'], [1]],
  ['there are no groups', [], []],
])('does not guess when %s', (_, starts, groups) => {
  const wcif = competition(starts, [{ id: ME, groups, second: 600 }])
  expect(ownScramble(best, ME, wcif)).toBeNull()
})

it('does not guess for somebody the competition does not list', () => {
  const wcif = competition(['09:00', '09:20'], [{ id: '2015XMPA01', groups: [1], second: 600 }])
  expect(ownScramble(best, ME, wcif)).toBeNull()
})
