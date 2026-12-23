import { fireEvent, render, screen } from '@testing-library/react'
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
  const faces = [...document.querySelectorAll('.face h2:not(.subheading)')]
  expect(faces.map(plainText)).toEqual([
    '17 personal records in 5 events',
    'Fastest of 20 on this scramble',
    'Tomas Quill was at 9 of your 11',
    '4th in Wrocław. The podium ends at 3rd.',
    'Down 35 places in the world in 3x3 single',
    '2.19 came up 3 times',
    '11 stops, 4,993 km',
  ])
  expect(text()).toContain('Single, Leipzig, 22 August. First under 6 seconds.')
  expect(text()).toContain('In 160 3x3 solves. Last year: 7 in 90.')
  expect(text()).toContain('It was the fastest of the five in 23 of 79 rounds.')
})

it('leaves out of a first competition what needs a past', () => {
  show(firstCompetition)
  expect(text()).not.toContain('when the year began')
  expect(text()).not.toContain('for the first time')
  expect(text()).not.toContain('end of last year')
  expect(headings(2)).toContain('You met 12 people')
  expect(headings(2)).toContain('8,241st in the world in 3x3 single')
  // A limit that every solve was under says nothing.
  expect(text()).not.toContain('Under 30 seconds')
})

it('shows a year without competing through the delegated competitions alone', () => {
  show(delegateOnly)
  expect(document.querySelectorAll('.face')).toHaveLength(2)
  expect(text()).toContain('You were there as the Delegate 13 times')
  expect(headings(2)).toContain('13 delegated, 5 with Ada Brink')
  expect(text()).not.toContain('Take it with you')
  expect(text()).toContain('Results from the')
})

it('tells who a Delegate worked with the most, and with whom each time', () => {
  show(delegate)
  expect(text()).toContain('And 5 times you were there as the Delegate')
  expect(headings(2)).toContain('5 delegated, 4 with Nils Harrow')
  expect(headings(3)).toContain('Other co-Delegates')
  expect(text()).toContain('White Cross 2026. With Nils Harrow and Ada Brink.')
})

it('tells of the only competition delegated, alone', () => {
  show(delegate, ({ delegated }) => {
    if (!delegated) return
    delegated.competitions = [{ ...delegated.competitions[0], with: [] }]
    delegated.with = []
  })
  expect(text()).toContain('And once you were there as the Delegate')
  expect(headings(2)).toContain('Delegated once')
  expect(headings(3)).not.toContain('Other co-Delegates')
})

it('leaves the Delegate out of the year of somebody who is not one', () => {
  show(fullYear)
  expect(text()).not.toContain('Delegate')
})

it('opens with another event when the main one has no faster single', () => {
  show(fullYear, ({ records }) => {
    records.events[0].single = null
  })
  expect(text()).toContain('Your 2x2 single when the year began')
})

it('marks a record that was only equalled', () => {
  show(fullYear, ({ records }) => {
    const single = records.events[0].single
    if (single) single.now = single.before ?? 0
  })
  expect(text()).toContain('Single equalled, Leipzig, 22 August.')
  expect(text()).not.toContain('6.01 → 6.01')
})

it('says that looking up the group did not work, and does not name the fastest', async () => {
  show(fullYear, ({ best }) => {
    if (!best) return
    best.field = null
    best.scrambles = ["R U R'", "U R U'"]
  })
  expect(await screen.findByText(/looking up which one was yours did not work/)).toBeTruthy()
  expect(headings(2)).toContain('Best solve: Leipzig, 22 August')
  expect(headings(3)).not.toContain('Same scramble, everyone’s time')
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
  expect(text()).toContain('Looking up which one was yours')
  expect(await screen.findByText(/You were assigned to group 2/)).toBeTruthy()
  expect(headings(2)).toContain('Fastest of 2 on this scramble')
  expect(text()).toContain("U R U'")
  expect(text()).toContain('Oskar Lind')
  expect(text()).not.toContain('ᚢ')
})

it.each([
  ['a place when nobody without a group was faster', 700, 'Fastest on this scramble'],
  ['no place when somebody without a group was faster', 500, 'Best solve: Leipzig, 22 August'],
])('gives %s', async (_, time, heading) => {
  showSecondGroup([time])
  expect(await screen.findByText(/One person with a time is not here/)).toBeTruthy()
  expect(headings(2)).toContain(heading)
  expect(headings(3)).toContain('Same scramble, by assigned group')
  expect(headings(3)).not.toContain('Same scramble, everyone’s time')
})

it('says there is no telling when the competition does not list the group', async () => {
  showSecondGroup([], { ownGroup: false })
  expect(await screen.findByText(/2 scramble groups, so there is no telling/)).toBeTruthy()
})

/** The places written in the race on the scramble. */
function racePlaces(): string[] {
  return [...document.querySelectorAll('.race li > span:first-child')].map(plainText)
}

it('leaves out the places when people without a group could change them', async () => {
  showSecondGroup([500, 510])
  expect(await screen.findByText(/^2 people with a time are not here/)).toBeTruthy()
  expect(text()).toContain('Places that could change because of that are left blank.')
  expect(racePlaces()).toEqual(['', ''])
})

it('leaves out only the places behind the fastest person without a group', async () => {
  showSecondGroup([610])
  expect(await screen.findByText(/One person with a time is not here/)).toBeTruthy()
  expect(headings(2)).toContain('Fastest on this scramble')
  expect(text()).toContain('Places that could change because of that are left blank.')
  expect(racePlaces()).toEqual(['1', ''])
})

it('gives the same place to two people with the same time', async () => {
  showSecondGroup([], { second: 597 })
  expect(await screen.findByText(/You were assigned to group 2/)).toBeTruthy()
  expect(racePlaces()).toEqual(['1', '1'])
})

it('says a tie on the average was decided by the best solve', () => {
  show(fullYear, ({ misses }) => {
    misses.closest[0].gap = 0
    if (misses.win) misses.win.gap = 0
  })
  expect(text()).toContain('One podium got away on a tie')
  expect(text()).toContain('3rd place had the same average with a faster best solve.')
  expect(text()).toContain('Won on a tie')
})

it('gives a face to what went well when nothing was missed', () => {
  show(fullYear, ({ misses }) => {
    misses.closest = []
  })
  expect(headings(2)).toContain('These went your way')
  expect(text()).not.toContain('got away')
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
    'Fourth in a final 3 times',
  )
})

it('makes no companion of somebody met once', () => {
  show(fullYear, ({ people }) => {
    if (!people) return
    people.met = 1
    people.together = [{ ...people.together[0], competitions: 1 }]
  })
  expect(text()).toContain('You met 1 person at competitions this year')
  expect(text()).not.toContain('kept running into')
})

it('compares the best week with the country represented, wherever the solve was', () => {
  show(delegate)
  expect(headings(3)).toContain('Fastest from Czechia that week')
  expect(text()).toContain('in Gdynia')
  expect(text()).toContain('Nobody else from Czechia had a faster official single')
})

it('keeps a world record seen in a year without a rank', () => {
  show(fullYear, ({ ranks }) => {
    ranks.results = []
    ranks.week = null
  })
  expect(headings(2)).toContain('There for a world record')
  expect(text()).not.toContain('Meanwhile, the rest of the world was practising too')
})

it('shows the first ranks, and the rest when asked', () => {
  show(fullYear)
  expect(screen.queryByText('4x4x4 average')).toBeNull()
  const before = document.querySelectorAll('.face--yellow .rows li').length
  fireEvent.click(screen.getByRole('button', { name: 'Show all 9' }))
  expect(screen.getByText('4x4x4 average')).toBeTruthy()
  // The button is gone, so the focus goes to the first row it brought.
  expect(document.activeElement).toBe(
    document.querySelectorAll('.face--yellow .rows li')[before],
  )
})

it('draws no conclusion from best attempts that look like chance', () => {
  show(fullYear, ({ oddities }) => {
    oddities.best_attempts = [16, 17, 15, 16, 15]
  })
  expect(text()).not.toContain('best attempt')
})

it('takes a season through its new places', () => {
  show(fullYear)
  expect(text()).toContain('4 of these places were new to you')
  expect(text()).toContain('And so were Lithuania and Germany.')
  expect(text()).toContain('4 countries: Poland, Czechia, Lithuania and Germany.')
  expect(text()).toContain('The longest break was 7 weeks, between Olsztyn and Leipzig.')
  expect(headings(3)).toContain('New places')
  expect(headings(3)).toContain('18 podiums')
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
  expect(headings(3)).toContain('New place')
  expect(text()).toContain('First competition in Hong Kong (China)')
})

it('names the competition around the longest break when it was in several cities', () => {
  let name = ''
  show(fullYear, ({ competitions, season }) => {
    const before = competitions[season.longest_break!.before]
    name = before.name
    Object.assign(before, { city: 'Multiple cities', lat: null, lon: null })
  })
  expect(text()).toMatch(/longest break was 7 weeks/)
  expect(text()).toContain(name)
  expect(text()).not.toMatch(/longest break[^.]*Multiple cities/)
})

it('does not call the places of a first year new', () => {
  show(fullYear, (wrapped) => {
    wrapped.first_year = true
  })
  expect(headings(2)).toContain('11 stops, 4,993 km')
  expect(text()).not.toContain('new to you')
  expect(headings(3)).not.toContain('New places')
})

it('has no journey in a year of one competition', () => {
  show(firstCompetition)
  expect(headings(2)).toContain('Rzeszów, 7 February')
  expect(text()).not.toContain('how far it took you')
  expect(text()).not.toContain('longest break')
  expect(document.querySelector('[data-label="competition day"]')).not.toBeNull()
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
  expect(text()).toContain('3 countries: Poland, Lithuania and Germany.')
})

it('counts the country of a competition held in many of its cities', () => {
  show(fullYear, ({ competitions }) => {
    Object.assign(competitions[1], { lat: null, lon: null, country: 'Kosovo', iso2: 'XK' })
  })
  expect(text()).toContain('4 countries: Poland, Kosovo, Lithuania and Germany.')
})

it('names a city once when the longest break was between two competitions in it', () => {
  show(fullYear, ({ competitions, season }) => {
    const { after, before } = season.longest_break!
    competitions[before].city = competitions[after].city
  })
  expect(text()).toContain('The longest break was 7 weeks, between two competitions in Olsztyn.')
})
