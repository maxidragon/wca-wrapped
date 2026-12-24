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

type OwnRecord = Wrapped['ranks']['own_records'][number]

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

/** What is drawn next to a sentence. */
function pictureOf(sentence: string): Element {
  const scenes = [...document.querySelectorAll('.scene')]
  const scene = scenes.find(({ firstElementChild: words }) => words && plainText(words).includes(sentence))
  if (!scene) throw new Error(`No scene says "${sentence}"`)
  return scene.children[1]
}

function topOf(sentence: string): string[] {
  return [...pictureOf(sentence).querySelectorAll('.top-list li')].map((row) =>
    [...row.children].filter((cell) => !cell.matches('.cubing-icon')).map(plainText).join(' '),
  )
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
    'Harvest Cubes 2026. The 3x3 final.',
    'You started 2026 345th in the world in OH single.',
    'Toruń. Lotte Jarnow gets a 28.96 4x4 average.',
    'Your 2x2 solves. Notice anything?',
    'And you didn’t only compete. You organized 4 comps.',
    'So, where did all this happen?',
    'Your biggest comp: Sune in June 2026. 112 people.',
    'That was your 2026',
  ])
  expect(text()).toContain('Then came 160 3x3 solves.')
  expect(text()).toContain('Leipzig, 3x3 second round. One solve left.')
  expect(text()).toMatch(/5\.97\. You’re sub-6\..*Do you remember the scramble\?.*20 people got this scramble/)
  expect(text()).toContain('You got 30 sub-7 solves this year. In 2025 you had 7.')
  expect(text()).toContain('You shared your comps with 127 people')
  expect(text()).toContain('52 were new faces')
  expect(text()).toContain('And three of them just kept showing up. 9 of your 11 comps each.')
  expect(text()).toContain('These three, of course.')
  expect(text()).toContain('Of those three, you faced Tomas Quill the most. 48 rounds. You’re winning.')
  expect(text()).toContain('He beat you in 24.')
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
})

it('counts the Delegates who do not fit in a sentence', () => {
  show(delegate, ({ delegated }) => {
    if (!delegated) return
    const closest = { ...delegated.with[0], competitions: 1 }
    const others = ['A', 'B', 'C', 'D', 'E'].map((name) => ({ ...closest, id: name, name }))
    delegated.with = [closest, ...others]
  })
  expect(text()).toContain('You also worked with A, B, C and 2 others.')
  // Everybody has one competition, which makes no top.
  expect(text()).not.toContain('delegated with the most')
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
  expect(text()).not.toContain('Do you remember the scramble?')
  expect(text()).not.toContain('came closest')
})

it('does not ask about a scramble that nobody has', () => {
  show(fullYear, ({ best }) => {
    if (best) best.scrambles = []
  })
  expect(text()).toContain('5.97. You’re sub-6.')
  expect(text()).not.toContain('Do you remember the scramble?')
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
  expect(await screen.findByText("U R U'")).toBeTruthy()
  expect(text()).not.toContain('group')
  expect(headings(2)).toContain('2 people got this scramble. You were the fastest.')
  expect(text()).toContain('Oskar Lind came closest, with 6.40.')
  expect(text()).not.toContain('ᚢ')
})

it.each([
  ['a place when nobody without a group was faster', 700, 'Nobody beat you on this scramble'],
  ['no place when somebody without a group was faster', 500, 'This was your scramble'],
])('gives %s', async (_, time, heading) => {
  showSecondGroup([time])
  expect(await screen.findByText("U R U'")).toBeTruthy()
  expect(headings(2)).toContain(heading)
})

it('says there is no telling when the competition does not list the group', async () => {
  showSecondGroup([], { ownGroup: false })
  expect(await screen.findByText(/2 scrambles, and the comp didn’t publish who got which/)).toBeTruthy()
})

it('names nobody as the closest when somebody without a group could have been closer', async () => {
  showSecondGroup([610])
  expect(await screen.findByText("U R U'")).toBeTruthy()
  expect(headings(2)).toContain('Nobody beat you on this scramble')
  expect(text()).not.toContain('came closest')
})

it('names who had the same time', async () => {
  showSecondGroup([], { second: 597 })
  expect(await screen.findByText("U R U'")).toBeTruthy()
  expect(text()).toContain('Oskar Lind got exactly the same time.')
})

it('says a tie on the average was decided by the best solve', () => {
  show(fullYear, ({ misses }) => {
    misses.closest[0].gap = 0
    if (misses.win) misses.win.gap = 0
  })
  expect(text()).toContain('Same average. He had the better single.')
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

/** Gives the people met most these numbers of competitions, and leaves out the others. */
function meet(counts: number[]): (wrapped: Wrapped) => void {
  return ({ people }) => {
    if (!people) throw new Error('Nobody was met')
    people.together = counts.map((competitions, index) => ({ ...people.together[index], competitions }))
  }
}

function groupOf(sentence: string): string[] {
  return [...pictureOf(sentence).querySelectorAll('.group figcaption')].map(plainText)
}

it('names the one person met most', () => {
  show(fullYear, meet([10, 9, 9]))
  expect(text()).toContain('And one of them just kept showing up. 10 of your 11 comps.')
  expect(text()).toContain('Tomas Quill, of course.')
  expect(text()).toContain('You and Tomas Quill: 48 rounds against each other. You’re winning.')
  expect(document.querySelector('.group')).toBeNull()
})

it('shows everybody who was met as often, and then the others', () => {
  show(fullYear, meet([9, 9, 9, 9, 7]))
  expect(text()).toContain('And four of them just kept showing up. 9 of your 11 comps each.')
  expect(groupOf('These four, of course.')).toEqual([
    'Tomas Quill',
    'Nilo Farrant',
    'Berit Osk',
    'Corvin Brusk',
  ])
  expect(topOf('The 5 people you saw the most.')).toHaveLength(5)
})

it('makes no top of people who are all level', () => {
  show(fullYear, meet([11, 11]))
  expect(text()).toContain('And two of them were at every single one.')
  expect(groupOf('These two, of course.')).toEqual(['Tomas Quill', 'Nilo Farrant'])
  expect(text()).not.toContain('you saw the most')
})

it('leaves room for more people when all five in the data are level', () => {
  show(fullYear, meet([9, 9, 9, 9, 9]))
  expect(text()).toContain('And some of them just kept showing up. 9 of your 11 comps each.')
  expect(groupOf('Like these five.')).toHaveLength(5)
  expect(text()).not.toContain('you saw the most')
})

it('says who was faced the most only when nobody else was faced as often', () => {
  show(fullYear, (wrapped) => {
    meet([9, 9])(wrapped)
    wrapped.people!.together[1].rounds = 48
  })
  expect(text()).toContain('You and Tomas Quill: 48 rounds against each other.')
  expect(text()).not.toContain('you faced')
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

it.each([
  [[5000, 5100, 5200, 5250, 5300], 5183, 'That’s 6% of your average. Pretty consistent.'],
  [[5000, 5005, 5010, 5015, 5020], 5010, 'That’s under 1% of your average. Pretty consistent.'],
  [[900, 900, 900, 900, 900], 900, 'That’s pretty consistent.'],
])('says how close together five solves %j were', (attempts, average, note) => {
  show(fullYear, ({ oddities }) => {
    if (oddities.tightest) Object.assign(oddities.tightest, { attempts, average })
  })
  expect(text()).toContain(note)
})

it('leaves out five solves that were not close together', () => {
  show(fullYear, ({ oddities }) => {
    if (oddities.tightest) oddities.tightest.attempts = [700, 900, 800, 750, 850]
  })
  expect(text()).not.toMatch(/pretty consistent/i)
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
  const picture = pictureOf('Last on the podium: 7.99.')
  expect(picture.querySelectorAll('.podium li')).toHaveLength(4)
  expect(plainText(picture.querySelector('.podium-beside')!)).toBe('Ida Norvell8.054')
})

it('lists the results when a place on the podium was shared', () => {
  show(fullYear, ({ misses }) => {
    misses.closest[0].rows[1].place = 1
  })
  expect(document.querySelector('.story.face--red .podium')).toBeNull()
  expect(plainText(document.querySelector('.cut-own')!)).toContain('Ida Norvell')
})

it('says when somebody won every round against the person', () => {
  show(fullYear, ({ people }) => {
    if (people?.hardest) people.hardest.behind = people.hardest.rounds
  })
  expect(text()).toContain('You two were in 26 rounds together.')
  expect(text()).toContain('He beat you in all of them.')
  expect(text()).toContain('Maybe next year.')
  expect(document.querySelectorAll('.round-tiles i')).toHaveLength(26)
  expect(document.querySelector('.round-not-lost')).toBeNull()
})

it('does not speak of an earlier year as this one', () => {
  show(fullYear, (wrapped) => {
    wrapped.year = 2025
    const { people } = wrapped
    if (people?.hardest) people.hardest.behind = people.hardest.rounds
  })
  expect(text()).toContain('that year')
  expect(text()).not.toMatch(/this year|next year/i)
})

it('leads to the other years at the end', () => {
  show(delegateOnly)
  const end = screen.getByText(/^Now see your/)
  expect(end.textContent).toBe('Now see your 2025 or 2024.')
  expect([...end.children].map((link) => link.getAttribute('href'))).toEqual([
    '/2012XMPD01/2025',
    '/2012XMPD01/2024',
  ])
})

it.each([
  ['m', 'He’s winning.', 'He beat you in 24.', 'He had the better single.'],
  ['f', 'She’s winning.', 'She beat you in 24.', 'She had the better single.'],
  [null, 'They’re winning.', 'They beat you in 24.', 'They had the better single.'],
] as const)('speaks of somebody by the gender the WCA has: %s', (gender, duel, rival, miss) => {
  show(fullYear, ({ people, misses }) => {
    const [companion] = people!.together
    Object.assign(companion, { gender, ahead: companion.behind, behind: companion.ahead })
    people!.hardest!.gender = gender
    const [closest] = misses.closest
    closest.gap = 0
    closest.rows.find(({ place }) => place === closest.cut)!.gender = gender
  })
  expect(text()).toContain(duel)
  expect(text()).toContain(rival)
  expect(text()).toContain(miss)
})

it('tells of a companion only once when they were also the hardest to beat', () => {
  show(fullYear, ({ people }) => {
    if (people?.hardest) people.hardest.id = people.together[0].id
  })
  expect(text()).toContain('you faced Tomas Quill the most')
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

it.each([
  [0, null],
  [1, 'You witnessed one other WR this year as well.'],
  [4, 'You witnessed 4 other WRs this year as well.'],
])('counts %i other world records seen in the year', (others, words) => {
  show(fullYear, ({ ranks }) => {
    const [record] = ranks.world_records
    ranks.world_records = [record, ...Array.from({ length: others }, () => ({ ...record }))]
  })
  if (words === null) expect(text()).not.toContain('You witnessed')
  else expect(text()).toContain(words)
})

it('says how many of the attempts were left before the best one', () => {
  show(fullYear, ({ best }) => {
    if (!best) return
    best.attempt = 3
    best.attempts = [739, 902, 597, 904, 678]
  })
  expect(text()).toContain('Leipzig, 3x3 second round. Then the third solve.')
})

it.each([
  ['first of five', 1, [597, 739, 902, 904, 678], '*5.97 7.39 9.02 9.04 6.78'],
  ['third of five', 3, [739, 902, 597, 904, 678], '7.39 9.02 *5.97 9.04 6.78'],
  ['only one', 1, [597], '*5.97'],
  ['sixth of many', 6, [700, 701, 702, 703, 704, 597, 705], '7.00 7.01 7.02 7.03 7.04 *5.97'],
])('shows the round around a best solve that was the %s', (_, attempt, attempts, round) => {
  show(fullYear, ({ best }) => {
    if (best) Object.assign(best, { attempt, attempts })
  })
  const bars = document.querySelector('.solve-waits')?.parentElement?.children ?? []
  const times = Array.from(bars, (bar) =>
    bar.classList.contains('solve-waits') ? `*${bar.textContent}` : bar.textContent,
  )
  expect(times.join(' ')).toBe(round)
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

it('follows the person met most with everybody else at the top', () => {
  show(fullYear)
  expect(topOf('The 5 people you saw the most.')).toEqual([
    '1 TQ Tomas Quill 9',
    '1 NF Nilo Farrant 9',
    '1 BO Berit Osk 9',
    '4 CB Corvin Brusk 8',
    '5 FK Fenna Kestle 7',
  ])
})

it('gives people with the same number one place, and leaves out the places they took', () => {
  show(fullYear, ({ people }) => {
    people?.together.forEach((other, index) => {
      other.competitions = [12, 9, 9, 9, 8][index]
    })
  })
  const sentence = 'The 5 people you saw the most.'
  expect(topOf(sentence).map((row) => row.split(' ')[0])).toEqual(['1', '2', '2', '2', '5'])
  expect(pictureOf(sentence).querySelectorAll('.top-list-first')).toHaveLength(1)
})

it('puts rivals level only when they won as many of as many rounds', () => {
  show(fullYear, ({ people }) => {
    if (!people) return
    const rounds = [[50, 50], [20, 20], [20, 20], [18, 20]]
    people.rivals = people.rivals
      .slice(0, 4)
      .map((rival, index) => ({ ...rival, behind: rounds[index][0], rounds: rounds[index][1] }))
  })
  const sentence = 'The 4 people who were hardest to beat.'
  expect(topOf(sentence).map((row) => row.split(' ')[0])).toEqual(['1', '2', '2', '4'])
  expect(pictureOf(sentence).querySelectorAll('.top-list-first')).toHaveLength(1)
})

it('follows the hardest person to beat with the others', () => {
  show(fullYear)
  const top = topOf('The 5 people who were hardest to beat.')
  expect(top).toHaveLength(5)
  expect(top[0]).toBe('1 IC Ivo Corlett 24/26')
})

it('makes no top of one person', () => {
  show(fullYear, ({ people }) => {
    if (!people) return
    people.together = people.together.slice(0, 1)
    people.rivals = people.rivals.slice(0, 1)
  })
  expect(text()).toContain('Tomas Quill, of course.')
  expect(text()).toContain('He beat you in 24.')
  expect(text()).not.toContain('you saw the most')
  expect(text()).not.toContain('hardest to beat')
})

it('lists the largest climbs, each event once', () => {
  show(fullYear)
  const top = topOf('Your 5 best climbs in the world ranking.')
  expect(top).toHaveLength(5)
  expect(top[0]).toBe('1 OH singlewas 345th 107th')
  const events = top.map((row) => row.split(' ')[1])
  expect(new Set(events).size).toBe(5)
  const [icon] = pictureOf('Your 5 best climbs in the world ranking.').querySelectorAll('.cubing-icon')
  expect(icon.classList).toContain('event-333oh')
})

it('puts the icon of an event above the sentence that brings it up', () => {
  show(fullYear)
  const sentences = [...document.querySelectorAll('.sentence:has(> .cubing-icon)')]
  const final = sentences.find((sentence) => plainText(sentence).startsWith('Wrocław, 3x3 final.'))
  expect(final?.firstElementChild?.classList).toContain('event-333')
})

it('makes no top of two climbs', () => {
  show(fullYear, ({ ranks }) => {
    const events = [...new Set(ranks.results.map(({ event }) => event))].slice(0, 2)
    ranks.results = ranks.results.filter(({ event }) => events.includes(event))
  })
  expect(text()).toContain('Then you passed')
  expect(text()).not.toContain('best climbs')
})

it('shows the best podium of several with the same person', () => {
  show(fullYear)
  const sentence = 'You and Tomas Quill were on the podium together 4 times. The best one: Frostbite Open 2026, OH.'
  const podium = pictureOf(sentence)
  expect([...podium.querySelectorAll('.podium-marked')].map(plainText)).toEqual([
    'Ida Norvell1',
    'Tomas Quill2',
  ])
  expect(plainText(podium)).toContain('Nilo Farrant')
})

it('names the only podium with the same person', () => {
  show(fullYear, ({ people }) => {
    if (people) people.together[0].podiums = 1
  })
  expect(text()).toContain('You and Tomas Quill were on the podium together once. Frostbite Open 2026, OH.')
  expect(text()).not.toContain('The best one')
})

it('only counts the shared podiums when the data does not say which they were', () => {
  show(fullYear, ({ people }) => {
    if (people) people.podium = null
  })
  expect(text()).toContain('And you were on the podium together 4 times.')
  expect(document.querySelector('.story.face--blue .podium')).toBeNull()
})

it('tells who somebody organized with', () => {
  show(fullYear)
  expect(text()).toContain('Fenna Kestle was there with you for 3 of them.')
  // A sixth person organized one of the competitions too.
  expect(topOf('The 5 people you organized with the most.')).toEqual([
    '1 FK Fenna Kestle 3',
    '2 TQ Tomas Quill 2',
    '2 NF Nilo Farrant 2',
    '4 CB Corvin Brusk 1',
    '4 DF Dalia Fyrn 1',
  ])
})

it('lists everybody when a Delegate worked with no more than five', () => {
  show(delegate)
  expect(topOf('Everyone you delegated with.')).toEqual([
    '1 NH Nils Harrow 4',
    '2 AB Ada Brink 1',
    '2 JM Joel Marsh 1',
  ])
  expect(text()).not.toContain('You also worked with')
})

it.each([
  [[3, 3, 1], 'These two were each there with you for 3 of them.', 2],
  [[5, 5, 5], 'These three were there with you every time.', 3],
  [[3, 3, 3, 3, 3, 3], '6 people were each there with you for 3 of them.', 5],
])('shows everybody who was there as often: %j', (counts, sentence, shown) => {
  show(delegate, ({ delegated }) => {
    if (!delegated) throw new Error('Nothing was delegated')
    const [closest] = delegated.with
    delegated.with = counts.map((competitions, index) => ({
      ...closest,
      id: String(index),
      name: `Person ${index}`,
      competitions,
    }))
  })
  expect(groupOf(sentence)).toHaveLength(shown)
  expect(document.querySelectorAll('.story.face--green .top-list')).toHaveLength(counts.includes(1) ? 1 : 0)
})

it('goes on from delegating to organizing', () => {
  show(delegate, (wrapped) => {
    wrapped.organized = wrapped.delegated
  })
  expect(headings(2)).toContain('And you didn’t only compete. You delegated 5 comps.')
  expect(headings(2)).toContain('And you organized 5 comps.')
})

it('shows a year without competing through the organized competitions alone', () => {
  show(delegateOnly, (wrapped) => {
    wrapped.organized = wrapped.delegated
    wrapped.delegated = null
  })
  expect(headings(2)).toEqual(['You organized 13 comps this year.'])
  expect(plainText(document.querySelector('.stats')!)).toBe('13 comps organized')
  expect(document.querySelector('[data-beat="13"][data-label="comps organized"]')).not.toBeNull()
})

function ownRecord(change: Partial<OwnRecord>): OwnRecord {
  return { competition: 7, event: '333oh', type: 'single', value: 968, mark: 'NR', ...change }
}

it('tells of the only record of the person', () => {
  show(fullYear, ({ ranks }) => {
    ranks.own_records = [ownRecord({})]
  })
  expect(text()).toContain('And that 9.68 OH single? That was a national record. Leipzig Layers 2026, 22 August.')
  expect(text()).not.toContain('And it wasn’t the only one.')
})

it('tells of the highest of several records first and lists each event once', () => {
  show(fullYear, ({ ranks }) => {
    ranks.own_records = [
      ownRecord({ competition: 1, value: 1010 }),
      ownRecord({ competition: 3, event: '222', type: 'average', value: 241, mark: 'AsR' }),
      ownRecord({ competition: 7, value: 968 }),
    ]
  })
  expect(text()).toContain('And that 2.41 2x2 average? That was an Asian record.')
  const others = 'And it wasn’t the only one. That’s 3 records in one year.'
  expect([...pictureOf(others).querySelectorAll('li')].map(plainText)).toEqual([
    '2x2 averageAsian record2.41',
    'OH singlenational record9.68',
  ])
})

it('says "a" before a European record', () => {
  show(fullYear, ({ ranks }) => {
    ranks.own_records = [ownRecord({ mark: 'ER' })]
  })
  expect(text()).toContain('That was a European record.')
})

it('counts the only nationals podium of the year among those of the career', () => {
  show(fullYear)
  expect(text()).toContain('Second in the country. Your 2nd nationals podium.')
})

it('says when a nationals podium was the first one', () => {
  show(fullYear, ({ nationals }) => {
    nationals!.earlier = 0
  })
  expect(text()).toContain('Your first nationals podium ever.')
})

it('lists several nationals podiums from the best one', () => {
  show(fullYear, ({ nationals }) => {
    nationals!.podiums.push(
      { competition: 8, event: '222', place: 3 },
      { competition: 8, event: '333oh', place: 1 },
    )
  })
  expect(headings(2)).toContain('Harvest Cubes 2026. The OH final.')
  expect(text()).toContain('National champion.')
  const all = 'You got 3 nationals podiums this year. That makes 4 in your career.'
  expect([...pictureOf(all).querySelectorAll('li')].map(plainText)).toEqual([
    'OH1st',
    '3x32nd',
    '2x23rd',
  ])
})

it('puts the biggest comp next to the smallest', () => {
  show(fullYear)
  expect(text()).toContain('Your biggest comp: Sune in June 2026. 112 people.')
  expect(text()).toContain('And the smallest: Baltic Parity 2026. 29 people.')
})

it('does not compare the sizes of a comp held in several places', () => {
  show(fullYear, ({ competitions }) => {
    competitions[5].lat = null
    competitions[5].lon = null
  })
  expect(text()).toContain('Your biggest comp: Harvest Cubes 2026. 96 people.')
})

it('compares no sizes when it does not know them', () => {
  show(fullYear, ({ competitions }) => {
    for (const stop of competitions) stop.competitors = null
  })
  expect(text()).not.toContain('Your biggest comp')
})

it('tells of the most solves at a comp and in the country', () => {
  show(fullYear)
  expect(text()).toContain('You did 61 solves at Harvest Cubes 2026. Your busiest comp of the year.')
  expect(text()).toContain('More than anybody else there. Same story at one other comp.')
  expect(text()).toContain('420 solves in the whole year. 20 of them were DNFs.')
  expect(text()).toContain('Only 2 people from Poland did more.')
  expect(topOf('The 5 people from Poland with the most solves.')).toHaveLength(5)
})

it('says that a single solve of the year was a DNF', () => {
  show(fullYear, ({ totals }) => {
    totals.dnfs = 1
  })
  expect(text()).toContain('420 solves in the whole year. 1 of them was a DNF.')
})

it('says nothing of DNFs in a year without any', () => {
  show(fullYear, ({ totals }) => {
    totals.dnfs = 0
  })
  expect(text()).toContain('420 solves in the whole year.')
  expect(text()).not.toContain('of them were DNFs')
})

it('tells of a comp where nobody did more solves when another one was busier', () => {
  show(fullYear, ({ solves }) => {
    solves!.most_at = [{ competition: 4, solves: 38, sharing: 1 }]
  })
  expect(text()).not.toContain('More than anybody else there.')
  expect(text()).toContain('And at Baltic Parity 2026, nobody did more than your 38.')
})

it('says how many others did as many solves', () => {
  show(fullYear, ({ solves }) => {
    solves!.most_at = [{ competition: 8, solves: 61, sharing: 2 }]
  })
  expect(text()).toContain('Nobody there did more. 2 people did as many.')
})

it('says nothing of the solves at an only comp where others did more', () => {
  show(firstCompetition)
  expect(text()).not.toContain('Your busiest comp')
  expect(text()).not.toContain('You did 10 solves at')
})

it('names the city with the most comps', () => {
  show(fullYear, ({ competitions }) => {
    competitions[3].city = competitions[10].city
    competitions[6].city = competitions[10].city
  })
  expect(headings(2)).toContain('One city saw more of you than any other.')
  expect(text()).toContain('Kraków, 3 times. That’s 3 of your 11 comps.')
})
