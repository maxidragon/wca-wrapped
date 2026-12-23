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
  return textContent.replaceAll('\u00a0', ' ').trim()
}

/** The text of the page, its introductions included. */
function text(): string {
  return plainText(document.body)
}

it('tells a full year', () => {
  show(fullYear)
  expect(headings(2)).toEqual([
    '2026 starts. You’re 0.02 seconds away from a sub-6 3x3.',
    '20 people got this scramble. You were the fastest.',
    'And that’s just one of your 17 PRs.',
    'You shared your comps with 127 people.',
    'Wrocław, 3x3 final. Last on the podium: 7.99.',
    'You started 2026 345th in the world in OH single.',
    'Toruń. Lotte Jarnow gets a 28.96 4x4 average.',
    'Your 2x2 solves. Notice anything?',
    'So, where did all this happen?',
    'That was your 2026',
  ])
  expect(text()).toContain('Then came 160 3x3 solves.')
  expect(text()).toContain('Leipzig, 3x3 second round. One solve left.')
  expect(text()).toContain('5.97. You’re sub-6.')
  expect(text()).toContain('You got 30 sub-7 solves this year. In 2025 you had 7.')
  expect(text()).toContain('You shared your comps with 127 people')
  expect(text()).toContain('52 were new faces')
  expect(text()).toContain('And one of them just kept showing up. 9 of your 11 comps.')
  expect(text()).toContain('Tomas Quill, of course.')
  expect(text()).toContain('48 rounds against each other. You’re winning.')
  expect(text()).toContain('They beat you in 24.')
  expect(text()).toContain('0.06 seconds. That’s all it was.')
  expect(text()).toContain('It goes both ways, though. Toruń. You won OH by 0.38 seconds.')
  expect(text()).toContain('Then you passed 238 people')
  expect(text()).toContain('9th in Poland, up from 41st.')
  expect(text()).toContain('…nobody from Poland beat your 6.26 3x3 single.')
  expect(text()).toContain('2.19. 2.19. 2.19.')
  expect(text()).toContain('0.37 seconds between the best and the worst.')
})

it('leaves out of a first competition what needs a past', () => {
  show(firstCompetition)
  expect(text()).not.toContain('2026 starts')
  expect(text()).not.toContain('new face')
  expect(text()).not.toContain('Then you passed')
  expect(text()).toContain('Your very first comp: First Steps 2026, 7 February.')
  expect(text()).toContain('You shared your comp with 12 people')
  expect(headings(2)).toContain('Your first 4 PRs.')
  expect(text()).toContain('Your 2x2 single is 4,901st in the world')
  // A limit that every solve was under says nothing.
  expect(text()).not.toContain('sub-30')
})

it('shows a year without competing through the delegated competitions alone', () => {
  show(delegateOnly)
  expect(document.querySelectorAll('.story')).toHaveLength(1)
  expect(headings(2)).toEqual(['You delegated 13 comps this year.'])
  expect(text()).toContain('Ada Brink was there with you for 5 of them.')
  expect(text()).toContain('Data from the')
})

it('tells who a Delegate worked with', () => {
  show(delegate)
  expect(headings(2)).toContain('And you didn’t only compete. You delegated 5 comps.')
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
  expect(headings(2)).toContain('And you didn’t only compete. You delegated 1 comp.')
  expect(text()).not.toContain('You also worked with')
})

it('leaves the Delegate out of the year of somebody who is not one', () => {
  show(fullYear)
  expect(text()).not.toContain('delegated')
})

it('opens with another event when the main one has no faster single', () => {
  show(fullYear, ({ records }) => {
    records.events[0].single = null
  })
  expect(text()).toMatch(/2026 starts\. (This is your|You’re .+ away from a sub-\d+) (?!3x3\b)/)
  // The best solve was no record, so it does not say that it was one.
  expect(text()).toContain('5.97. Your best of 2026.')
})

it('counts a record that was only equalled as no improvement', () => {
  show(fullYear, ({ records }) => {
    const { single } = records.events[0]
    if (single) single.now = single.before ?? 0
  })
  expect(text()).toContain('5.97. Your best of 2026.')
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
  expect(text()).toContain('And then you took 2 moves off it.')
})

it('has something to say in a year without a record', () => {
  show(fullYear, ({ records }) => {
    Object.assign(records, { count: 0, events: [], run: null })
  })
  expect(headings(2)).toContain('420 solves. No PRs. It happens.')
})

it('says that looking up the group did not work, and does not name the fastest', async () => {
  show(fullYear, ({ best }) => {
    if (!best) return
    best.field = null
    best.scrambles = ["R U R'", "U R U'"]
  })
  expect(await screen.findByText(/we couldn’t look up which one was yours/)).toBeTruthy()
  expect(headings(2)).toContain('Which scramble was it?')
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
  ['no place when somebody without a group was faster', 500, 'This was your scramble'],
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
  expect(text()).toContain('Same average. They had the better single.')
  expect(text()).toContain('You won OH with the same average as Tomas Quill and a better single.')
  expect(text()).not.toContain('0.00')
})

it('gives a face to what went well when nothing was missed', () => {
  show(fullYear, ({ misses }) => {
    misses.closest = []
  })
  expect(headings(2)).toContain('Toruń. You won OH by 0.38 seconds.')
  expect(text()).not.toContain('It goes both ways')
  expect(text()).not.toContain('Last on the podium')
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
  expect(document.querySelector('.story.face--red')).toBeNull()
})

it('keeps the fourth places of a year with nothing else close', () => {
  show(fullYear, ({ misses }) => {
    Object.assign(misses, { closest: [], win: null, advance: null, climb: null, fourth_places: 3 })
  })
  expect(plainText(document.querySelector('.story.face--red h2')!)).toBe('You came fourth. 3 times. Ouch.')
})

it('makes no companion of somebody met once', () => {
  show(fullYear, ({ people }) => {
    if (!people) return
    people.met = 1
    people.together = [{ ...people.together[0], competitions: 1 }]
  })
  expect(text()).toContain('You shared your comps with 1 person')
  expect(text()).not.toContain('Tomas Quill, of course')
  expect(text()).not.toContain('kept showing up')
})

it('compares the best week with the country represented, wherever the solve was', () => {
  show(delegate)
  expect(text()).toContain('…nobody from Czechia beat your 6.73 3x3 single.')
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
    oddities.tightest = null
    oddities.best_attempts = [16, 17, 15, 16, 15]
  })
  expect(text()).not.toContain('Which of your five solves')
})

it('leaves out five solves that were not close together', () => {
  show(fullYear, ({ oddities }) => {
    if (oddities.tightest) oddities.tightest.attempts = [700, 900, 800, 750, 850]
  })
  expect(text()).not.toContain('Now that’s consistent')
  expect(text()).toContain('Which of your five solves is the best one most often?')
  expect(text()).toContain('The second one. It was your best in 23 of 79 rounds.')
})

it('takes a season through its new places', () => {
  show(fullYear)
  expect(text()).toContain('4,993 km from comp to comp.')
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
  expect(text()).toContain('4,993 km from comp to comp.')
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
  expect(text()).toContain('You two were in 26 rounds together.')
  expect(text()).toContain('They beat you in all of them.')
  expect(text()).toContain('Maybe next year.')
  expect(document.querySelectorAll('.round-tiles i')).toHaveLength(26)
  expect(document.querySelector('.round-not-lost')).toBeNull()
})

it('tells of a companion only once when they were also the hardest to beat', () => {
  show(fullYear, ({ people }) => {
    if (people?.hardest) people.hardest.id = people.together[0].id
  })
  expect(text()).toContain('Tomas Quill, of course.')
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
  expect(text()).toContain(`Lotte Jarnow gets ${words} 4x4 average.`)
})

it('says how many of the attempts were left before the best one', () => {
  show(fullYear, ({ best }) => {
    if (!best) return
    best.attempt = 3
    best.attempts = [739, 902, 597, 904, 678]
  })
  expect(text()).toContain('Leipzig, 3x3 second round. Then the third solve.')
  // What came after it is not in the story, and neither is what is still to come.
  expect(document.querySelectorAll('.solve-bars li')).toHaveLength(3 + 5)
})

it('tells of a record that is not near a round time without one', () => {
  show(delegate)
  expect(headings(2)).toContain('2026 starts. This is your 3x3 PR.')
  expect(text()).toContain('6.37. New PR.')
})

it('names a competition held in several cities instead of its city', () => {
  show(fullYear, ({ best, competitions }) => {
    if (!best) return
    Object.assign(competitions[best.competition], { city: 'Multiple cities', lat: null, lon: null })
  })
  expect(text()).toContain('Leipzig Layers 2026, 3x3 second round. One solve left.')
  expect(text()).not.toContain('Multiple cities')
})
