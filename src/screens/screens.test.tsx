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
    '17 PRs',
    '20 people got this scramble. You were the fastest.',
    'Tomas Quill was at 9 of your 11 comps',
    'Ivo Corlett beat you in 24 of 26 rounds',
    '0.06 seconds off the podium',
    '6.26 3x3 single. Nobody from Poland was faster that week',
    'Now that’s consistent',
    'That was your 2026',
  ])
  expect(text()).toContain('You’re sub-6 now')
  expect(text()).toContain('You got 30 sub-7 solves this year. In 2025 you had 7.')
  expect(text()).toContain('You shared your comps with 127 people')
  expect(text()).toContain('52 were new faces')
  expect(text()).toContain('48 rounds against each other. You’re winning.')
  expect(text()).toContain('Then you passed 238 people')
  expect(text()).toContain('9th in Poland, up from 41st.')
  expect(text()).toContain('Lotte Jarnow got a 28.96 4x4 average')
  expect(text()).toContain('2.19. 2.19. 2.19.')
  expect(text()).toContain('was the best of the five in 23 of 79 rounds')
})

it('leaves out of a first competition what needs a past', () => {
  show(firstCompetition)
  expect(text()).not.toContain('going into 2026')
  expect(text()).not.toContain('new face')
  expect(text()).not.toContain('Then you passed')
  expect(text()).toContain('Your very first comp: First Steps 2026, 7 February.')
  expect(text()).toContain('You shared your comps with 12 people')
  expect(headings(3)).toContain('Your first results')
  expect(text()).toContain('Your 2x2 single is 4,901st in the world')
  // A limit that every solve was under says nothing.
  expect(text()).not.toContain('sub-30')
})

it('shows a year without competing through the delegated competitions alone', () => {
  show(delegateOnly)
  expect(document.querySelectorAll('.face')).toHaveLength(2)
  expect(headings(2)).toEqual(['13 comps you delegated'])
  expect(text()).toContain('Ada Brink was there with you for 5 of them.')
  expect(text()).toContain('Data from the')
})

it('tells who a Delegate worked with', () => {
  show(delegate)
  expect(headings(2)).toContain('5 comps you delegated')
  expect(text()).toContain('Nils Harrow was there with you for 4 of them.')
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
  expect(headings(2)).toContain('1 comp you delegated')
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
  expect(text()).toContain('PR going into 2026')
  expect(text()).not.toContain('Your 3x3 PR going into')
})

it('counts a record that was only equalled as no improvement', () => {
  show(fullYear, ({ records }) => {
    const { single } = records.events[0]
    if (single) single.now = single.before ?? 0
  })
  expect(text()).not.toContain('Your 3x3 PR going into')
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
  expect(text()).toContain('You took 2 moves off it')
})

it('has something to say in a year without a record', () => {
  show(fullYear, ({ records }) => {
    Object.assign(records, { count: 0, events: [], run: null })
  })
  expect(headings(2)).toContain('No PRs this year')
  expect(text()).toContain('420 solves and not one of them. It happens.')
})

it('says that looking up the group did not work, and does not name the fastest', async () => {
  show(fullYear, ({ best }) => {
    if (!best) return
    best.field = null
    best.scrambles = ["R U R'", "U R U'"]
  })
  expect(await screen.findByText(/we couldn’t look up which one was yours/)).toBeTruthy()
  expect(headings(2)).toContain('Your best solve, in Leipzig')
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
  expect(await screen.findByText(/You were in group 2, so this was your scramble/)).toBeTruthy()
  expect(headings(2)).toContain('2 people got this scramble. You were the fastest.')
  expect(text()).toContain("U R U'")
  expect(text()).toContain('Oskar Lind came closest, with 6.40.')
  expect(text()).not.toContain('ᚢ')
})

it.each([
  ['a place when nobody without a group was faster', 700, 'Nobody beat you on this scramble'],
  ['no place when somebody without a group was faster', 500, 'Your best solve, in Leipzig'],
])('gives %s', async (_, time, heading) => {
  showSecondGroup([time])
  expect(await screen.findByText(/You were in group 2/)).toBeTruthy()
  expect(headings(2)).toContain(heading)
})

it('says there is no telling when the competition does not list the group', async () => {
  showSecondGroup([], { ownGroup: false })
  expect(await screen.findByText(/2 scrambles, and the comp didn’t publish who got which/)).toBeTruthy()
})

it('names nobody as the closest when somebody without a group could have been closer', async () => {
  showSecondGroup([610])
  expect(await screen.findByText(/You were in group 2/)).toBeTruthy()
  expect(headings(2)).toContain('Nobody beat you on this scramble')
  expect(text()).not.toContain('came closest')
})

it('names who had the same time', async () => {
  showSecondGroup([], { second: 597 })
  expect(await screen.findByText(/You were in group 2/)).toBeTruthy()
  expect(text()).toContain('Oskar Lind got exactly the same time.')
})

it('says a tie on the average was decided by the best solve', () => {
  show(fullYear, ({ misses }) => {
    misses.closest[0].gap = 0
    if (misses.win) misses.win.gap = 0
  })
  expect(headings(2)).toContain('0.00 seconds off the podium')
  expect(text()).toContain('Same average, but they had the better single.')
  expect(text()).toContain('on a better single than Tomas Quill, with the same average')
})

it('gives a face to what went well when nothing was missed', () => {
  show(fullYear, ({ misses }) => {
    misses.closest = []
  })
  expect(headings(2)).toContain('0.38 seconds won you OH in Toruń')
  expect(text()).not.toContain('off the podium')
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
    '3 fourth places. Ouch',
  )
})

it('makes no companion of somebody met once', () => {
  show(fullYear, ({ people }) => {
    if (!people) return
    people.met = 1
    people.together = [{ ...people.together[0], competitions: 1 }]
  })
  expect(text()).toContain('You shared your comps with 1 person')
  expect(text()).not.toContain('Tomas Quill was at')
})

it('compares the best week with the country represented, wherever the solve was', () => {
  show(delegate)
  expect(headings(2)).toContain('6.73 3x3 single. Nobody from Czechia was faster that week')
  expect(document.querySelector('[data-label="3x3 single, Gdynia"]')).not.toBeNull()
})

it('keeps a world record seen in a year without a rank', () => {
  show(fullYear, ({ ranks }) => {
    ranks.results = []
    ranks.week = null
  })
  expect(text()).toContain('World record. And you were there.')
  expect(text()).not.toContain('in the world')
})

it('shows the best rank in a year in which none got better', () => {
  show(fullYear, ({ ranks }) => {
    for (const { world } of ranks.results) world.before = world.now - 1
  })
  expect(text()).toMatch(/Your .+ is \d+(st|nd|rd|th) in the world/)
  expect(text()).not.toContain('Then you passed')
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
  expect(text()).not.toContain('Now that’s consistent')
})

it('takes a season through its new places', () => {
  show(fullYear)
  expect(text()).toContain('4,993 km between your comps')
  expect(text()).toContain('All for 1 hour and 29 minutes of solving.')
  expect(text()).toContain('You’d never competed in 4 of these cities')
  expect(text()).toContain('Also your first time in Lithuania and Germany.')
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
  expect(text()).toContain('You’d never competed in Hong Kong (China) before')
})

it('does not call the places of a first year new', () => {
  show(fullYear, (wrapped) => {
    wrapped.first_year = true
  })
  expect(text()).toContain('4,993 km between your comps')
  expect(text()).not.toContain('never competed')
})

it('has no journey in a year of one competition', () => {
  show(firstCompetition)
  expect(text()).not.toContain('km')
  expect(document.querySelector('.trip')).toBeNull()
})

it('leaves a competition in several countries out of the new ones', () => {
  show(fullYear, ({ competitions }) => {
    Object.assign(competitions[1], {
      lat: null,
      lon: null,
      country: 'Multiple Countries (Asia)',
      iso2: 'XA',
      new_country: true,
    })
  })
  expect(text()).not.toContain('Multiple Countries')
})

it('counts the country of a competition held in many of its cities as new', () => {
  show(fullYear, ({ competitions }) => {
    Object.assign(competitions[1], {
      lat: null,
      lon: null,
      country: 'Kosovo',
      iso2: 'XK',
      new_country: true,
    })
  })
  expect(text()).toContain('Kosovo')
})

it('stands the person next to a podium that they missed', () => {
  show(fullYear)
  expect(document.querySelectorAll('.podium li')).toHaveLength(4)
  expect(plainText(document.querySelector('.podium-beside')!)).toBe('Ida Norvell8.054')
})

it('lists the results when a place on the podium was shared', () => {
  show(fullYear, ({ misses }) => {
    misses.closest[0].rows[1].place = 1
  })
  expect(document.querySelector('.podium')).toBeNull()
  expect(plainText(document.querySelector('.cut-own')!)).toContain('Ida Norvell')
})

it('says when somebody won every round against the person', () => {
  show(fullYear, ({ people }) => {
    if (people?.hardest) people.hardest.behind = people.hardest.rounds
  })
  expect(headings(2)).toContain('Ivo Corlett beat you in all 26 rounds')
  expect(text()).toContain('Maybe next year.')
  expect(document.querySelectorAll('.round-tiles i')).toHaveLength(26)
  expect(document.querySelector('.round-not-lost')).toBeNull()
})

it('tells of a companion only once when they were also the hardest to beat', () => {
  show(fullYear, ({ people }) => {
    if (people?.hardest) people.hardest.id = people.together[0].id
  })
  expect(text()).not.toContain('beat you in')
})

it('counts a time that came back too often to repeat it', () => {
  show(fullYear, ({ oddities }) => {
    if (oddities.repeated) oddities.repeated.count = 5
  })
  expect(text()).toContain('You got 2.19 5 times')
})

it.each([
  [896, 'an 8.96'],
  [1103, 'an 11.03'],
  [2896, 'a 28.96'],
])('puts the right article before a world record of %i', (value, words) => {
  show(fullYear, ({ ranks }) => {
    ranks.world_records[0].value = value
  })
  expect(text()).toContain(`Lotte Jarnow got ${words} 4x4 average`)
})
