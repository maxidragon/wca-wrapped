import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import delegate from '../../fixtures/delegate.json'
import delegateOnly from '../../fixtures/delegate-only.json'
import firstCompetition from '../../fixtures/first-competition.json'
import fullYear from '../../fixtures/year.json'
import { WrappedResponse, type Wrapped } from '../wrapped/format.ts'
import { WrappedPage } from './WrappedPage.tsx'

beforeEach(() => {
  // Nobody in the fixtures has a profile to take a photo from.
  vi.stubGlobal('fetch', async () => new Response(null, { status: 404 }))
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

/** Shows a fixture after `change` has made it another year. */
function show(fixture: unknown, change: (wrapped: Wrapped) => void = () => {}): void {
  const year = WrappedResponse.parse(structuredClone(fixture))
  change(year.wrapped)
  render(
    <MemoryRouter>
      <WrappedPage year={year} />
    </MemoryRouter>,
  )
}

function headings(level: number): string[] {
  return screen.getAllByRole('heading', { level }).map(plainText)
}

/** Text with plain spaces in place of those that keep a number with its unit. */
function plainText({ textContent }: Element): string {
  return textContent.replaceAll('\u00a0', ' ')
}

/** The text of the page, its introductions included. */
function text(): string {
  return plainText(document.body)
}

it('tells a full year', () => {
  show(fullYear)
  expect(headings(2)).toEqual([
    '17 personal records',
    'Fastest of 20 on this scramble',
    '127 people you met at competitions',
    'You met Tomas Quill 9 times',
    '0.06 seconds short of the podium in Wrocław',
    '6.26 the fastest 3x3 single from Poland that week',
    'Five solves within 0.37 seconds',
    'Share your 2026',
  ])
  expect(text()).toContain('This year you got it under 6 seconds')
  expect(text()).toContain('30 of your 160 3x3 solves were under 7 seconds. In 2025 it was 7 of 90.')
  expect(text()).toContain('You’ve moved up 238 places')
  expect(text()).toContain('was the best of the five in 23 of 79 rounds')
})

it('leaves out of a first competition what needs a past', () => {
  show(firstCompetition)
  expect(text()).not.toContain('at the start of 2026')
  expect(text()).not.toContain('for the first time')
  expect(text()).not.toContain('at the end of 2025')
  expect(text()).toContain('Your first competition was First Steps 2026, 7 February.')
  expect(headings(2)).toContain('12 people you met at competitions')
  expect(headings(3)).toContain('Your first results')
  expect(text()).toContain('Your world rank in 2x2 single')
  // A limit that every solve was under says nothing.
  expect(text()).not.toContain('under 30 seconds')
})

it('shows a year without competing through the delegated competitions alone', () => {
  show(delegateOnly)
  expect(document.querySelectorAll('.face')).toHaveLength(2)
  expect(headings(2)).toEqual(['13 competitions you delegated'])
  expect(text()).toContain('Ada Brink was there for 5 of them.')
  expect(text()).toContain('Data from the')
})

it('tells who a Delegate worked with', () => {
  show(delegate)
  expect(headings(2)).toContain('5 competitions you delegated')
  expect(text()).toContain('Nils Harrow was there for 4 of them.')
  expect(text()).toContain('You also worked with Ada Brink and Joel Marsh.')
})

it('counts the Delegates who do not fit in a sentence', () => {
  show(delegate, ({ delegated }) => {
    if (!delegated) return
    const [closest] = delegated.with
    const others = ['A', 'B', 'C', 'D', 'E'].map((name) => ({ ...closest, id: name, name }))
    delegated.with = [closest, ...others]
  })
  expect(text()).toContain('You also worked with A, B, C and 2 others.')
})

it('tells of the only competition delegated, alone', () => {
  show(delegate, ({ delegated }) => {
    if (!delegated) return
    delegated.competitions = [{ ...delegated.competitions[0], with: [] }]
    delegated.with = []
  })
  expect(headings(2)).toContain('1 competition you delegated')
  expect(text()).not.toContain('You also worked with')
})

it('leaves the Delegate out of the year of somebody who is not one', () => {
  show(fullYear)
  expect(text()).not.toContain('Delegate')
})

it('opens with another event when the main one has no faster single', () => {
  show(fullYear, ({ records }) => {
    records.events[0].single = null
  })
  expect(text()).toContain('single at the start of 2026')
  expect(text()).not.toContain('Your best 3x3 single at the start')
})

it('counts a record that was only equalled as no improvement', () => {
  show(fullYear, ({ records }) => {
    const { single } = records.events[0]
    if (single) single.now = single.before ?? 0
  })
  expect(text()).not.toContain('Your best 3x3 single at the start')
  expect(text()).not.toContain('was 6.01')
})

it('counts the moves that a Fewest Moves single got shorter by', () => {
  show(fullYear, ({ records }) => {
    records.events = [
      {
        ...records.events[0],
        event: '333fm',
        single: { ...records.events[0].single!, before: 27, now: 25, barrier: null },
        average: null,
      },
    ]
  })
  expect(text()).toContain('Now it’s 2 moves shorter')
})

it('has something to say in a year without a record', () => {
  show(fullYear, ({ records }) => {
    Object.assign(records, { count: 0, events: [], run: null })
  })
  expect(headings(2)).toContain('No personal records this year')
  expect(text()).toContain('You did 420 solves in 5 events.')
})

it('says that looking up the group did not work, and does not name the fastest', async () => {
  show(fullYear, ({ best }) => {
    if (!best) return
    best.field = null
    best.scrambles = ["R U R'", "U R U'"]
  })
  expect(await screen.findByText(/looking up which one was yours didn’t work/)).toBeTruthy()
  expect(headings(2)).toContain('Best solve: Leipzig, 22 August')
  expect(text()).not.toContain('came closest')
})

/**
 * Shows a best solve from the second of two groups, or from a group nobody wrote down, and other
 * people with these times whose group is unknown.
 */
function showSecondGroup(ungrouped: number[] = [], { ownGroup = true, second = 640 } = {}): void {
  const wcif = {
    formatVersion: '2.0',
    persons: [
      {
        name: 'Ida Norvell',
        wcaId: '2017XMPL01',
        registrantId: 1,
        assignments: ownGroup ? [{ activityId: 12, assignmentCode: 'competitor' }] : [],
      },
      {
        name: 'Oskar Lind (ᚢ)',
        wcaId: '2015XMPA01',
        registrantId: 2,
        assignments: [{ activityId: 12, assignmentCode: 'competitor' }],
      },
    ],
    events: [
      {
        rounds: [
          {
            id: '333-r2',
            results: [
              { personId: 1, attempts: [800, 810, 820, 830, 597].map((value) => ({ value })) },
              { personId: 2, attempts: [800, 810, 820, 830, second].map((value) => ({ value })) },
              ...ungrouped.map((value) => ({
                personId: 3,
                attempts: [800, 810, 820, 830, value].map((time) => ({ value: time })),
              })),
            ],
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
                  childActivities: [
                    { id: 11, activityCode: '333-r2-g1', startTime: '2026-08-22T09:00:00Z' },
                    { id: 12, activityCode: '333-r2-g2', startTime: '2026-08-22T09:20:00Z' },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  }
  vi.stubGlobal('fetch', async (address: string) =>
    address.endsWith('/competitions/LeipzigLayers2026/wcif/version/2')
      ? Response.json(wcif)
      : new Response(null, { status: 404 }),
  )
  show(fullYear, ({ best }) => {
    if (!best) return
    best.field = null
    best.scrambles = ["R U R'", "U R U'"]
  })
}

it('finds the scramble of the group the competition put the person in', async () => {
  showSecondGroup()
  expect(text()).toContain('Looking up which scramble was yours.')
  expect(await screen.findByText(/scramble of group 2, where you were assigned/)).toBeTruthy()
  expect(headings(2)).toContain('Fastest of 2 on this scramble')
  expect(text()).toContain("U R U'")
  expect(text()).toContain('Oskar Lind came closest, with 6.40.')
  expect(text()).not.toContain('ᚢ')
})

it.each([
  ['a place when nobody without a group was faster', 700, 'Fastest on this scramble'],
  ['no place when somebody without a group was faster', 500, 'Best solve: Leipzig, 22 August'],
])('gives %s', async (_, time, heading) => {
  showSecondGroup([time])
  expect(await screen.findByText(/scramble of group 2/)).toBeTruthy()
  expect(headings(2)).toContain(heading)
})

it('says there is no telling when the competition does not list the group', async () => {
  showSecondGroup([], { ownGroup: false })
  expect(await screen.findByText(/2 scrambles, and the competition doesn’t say which one was yours/)).toBeTruthy()
})

it('names nobody as the closest when somebody without a group could have been closer', async () => {
  showSecondGroup([610])
  expect(await screen.findByText(/scramble of group 2/)).toBeTruthy()
  expect(headings(2)).toContain('Fastest on this scramble')
  expect(text()).not.toContain('came closest')
})

it('names who had the same time', async () => {
  showSecondGroup([], { second: 597 })
  expect(await screen.findByText(/scramble of group 2/)).toBeTruthy()
  expect(text()).toContain('Oskar Lind had the same time.')
})

it('says a tie on the average was decided by the best solve', () => {
  show(fullYear, ({ misses }) => {
    misses.closest[0].gap = 0
    if (misses.win) misses.win.gap = 0
  })
  expect(headings(2)).toContain('0.00 seconds short of the podium in Wrocław')
  expect(text()).toContain('The averages were the same, so the best solve decided')
  expect(text()).toContain('with the same average as Tomas Quill, because your best solve was faster')
})

it('gives a face to what went well when nothing was missed', () => {
  show(fullYear, ({ misses }) => {
    misses.closest = []
  })
  expect(headings(2)).toContain('0.38 seconds was how close it was when you won OH in Toruń')
  expect(text()).not.toContain('short of')
})

it('leaves out near misses when a year had none and nothing close either', () => {
  show(fullYear, ({ misses }) => {
    Object.assign(misses, {
      closest: [],
      win: null,
      advance: null,
      climb: null,
      fourth_places: 0,
    })
  })
  expect(document.querySelector('.face.face--red')).toBeNull()
})

it('keeps the fourth places of a year with nothing else close', () => {
  show(fullYear, ({ misses }) => {
    Object.assign(misses, { closest: [], win: null, advance: null, climb: null, fourth_places: 3 })
  })
  expect(plainText(document.querySelector('.face.face--red h2')!)).toBe(
    '3 finals you finished in fourth place',
  )
})

it('makes no companion of somebody met once', () => {
  show(fullYear, ({ people }) => {
    if (!people) return
    people.met = 1
    people.together = [{ ...people.together[0], competitions: 1 }]
  })
  expect(headings(2)).toContain('1 person you met at competitions')
  expect(text()).not.toContain('You met Tomas Quill')
})

it('compares the best week with the country represented, wherever the solve was', () => {
  show(delegate)
  expect(headings(2)).toContain('6.73 the fastest 3x3 single from Czechia that week')
  expect(document.querySelector('[data-label="3x3 single, Gdynia"]')).not.toBeNull()
})

it('keeps a world record seen in a year without a rank', () => {
  show(fullYear, ({ ranks }) => {
    ranks.results = []
    ranks.week = null
  })
  expect(headings(2)).toContain('You saw a world record')
  expect(text()).not.toContain('Your world rank')
})

it('shows the best rank in a year in which none got better', () => {
  show(fullYear, ({ ranks }) => {
    for (const { world } of ranks.results) world.before = world.now - 1
  })
  expect(text()).toContain('Your world rank in')
  expect(text()).not.toContain('You’ve moved up')
})

it('draws no conclusion from best attempts that look like chance', () => {
  show(fullYear, ({ oddities }) => {
    oddities.best_attempts = [16, 17, 15, 16, 15]
  })
  expect(text()).not.toContain('best of the five')
})

it('leaves out five solves that were not close together', () => {
  show(fullYear, ({ oddities }) => {
    if (oddities.tightest) oddities.tightest.attempts = [700, 900, 800, 750, 850]
  })
  expect(text()).not.toContain('Five solves')
})

it('takes a season through its new places', () => {
  show(fullYear)
  expect(text()).toContain('4,993 km between your competitions')
  expect(text()).toContain('through Poland, Czechia, Lithuania and Germany.')
  expect(text()).toContain('4 of the cities were new to you')
  expect(text()).toContain('So were Lithuania and Germany.')
})

it('names a new country also when the competition there was in several cities', () => {
  show(fullYear, ({ competitions }) => {
    for (const competition of competitions) {
      Object.assign(competition, { new_place: false, new_country: false })
    }
    Object.assign(competitions[1], {
      city: 'Multiple cities',
      lat: null,
      lon: null,
      country: 'Hong Kong, China',
      iso2: 'HK',
      new_country: true,
    })
  })
  expect(text()).toContain('Hong Kong (China) was new to you')
})

it('does not call the places of a first year new', () => {
  show(fullYear, (wrapped) => {
    wrapped.first_year = true
  })
  expect(text()).toContain('4,993 km between your competitions')
  expect(text()).not.toContain('new to you')
})

it('has no journey in a year of one competition', () => {
  show(firstCompetition)
  expect(text()).not.toContain('km')
  expect(document.querySelector('.trip')).toBeNull()
})

it('leaves a competition without one country out of the countries', () => {
  show(fullYear, ({ competitions }) => {
    Object.assign(competitions[1], {
      lat: null,
      lon: null,
      country: 'Multiple Countries (Asia)',
      iso2: 'XA',
    })
  })
  expect(text()).toContain('through Poland, Lithuania and Germany.')
})

it('counts the country of a competition held in many of its cities', () => {
  show(fullYear, ({ competitions }) => {
    Object.assign(competitions[1], { lat: null, lon: null, country: 'Kosovo', iso2: 'XK' })
  })
  expect(text()).toContain('through Poland, Kosovo, Lithuania and Germany.')
})
