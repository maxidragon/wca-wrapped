import { CountryShape } from '../map/CountryShape.tsx'
import { BigValue } from '../page/BigValue.tsx'
import { Crowd } from '../page/Crowd.tsx'
import { Story, type Scene } from '../page/Story.tsx'
import { TopList } from '../page/TopList.tsx'
import { countryInText, list, noun, number, plural, times } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { favouriteCities } from '../wrapped/cities.ts'
import { thisYear } from '../wrapped/years.ts'

type Competition = Wrapped['competitions'][number]
type Solves = NonNullable<Wrapped['solves']>
type Most = Solves['most_at'][number]
type InCountry = NonNullable<Solves['country']>

/** The comps next to each other: the city of most of them, the largest, and the most solves. */
export function Comps({ wrapped }: { wrapped: Wrapped }) {
  const { competitions, solves } = wrapped
  const scenes: Scene[] = [...cityScenes(competitions, wrapped.year), ...sizeScenes(competitions)]
  if (solves) {
    scenes.push(...busiestScenes(solves, competitions))
    if (solves.country) scenes.push(...countryScenes(solves.country, wrapped))
  }
  return scenes.length > 0 && <Story color="yellow" scenes={scenes} />
}

function cityScenes(competitions: Competition[], year: number): Scene[] {
  const favourite = favouriteCities(competitions)
  if (!favourite) return []
  const { cities, count } = favourite
  const total = cities.length * count
  const each = cities.length > 1 ? `, ${times(count)} each` : ''
  const beat = { value: String(count), label: `comps in ${list(cities)}` }
  if (total === competitions.length) {
    const all = total === 2 ? 'Both' : `All ${total}`
    return [{ beats: [{ text: `${all} of your comps were in ${list(cities)}${each}.`, ...beat }] }]
  }
  return [
    {
      beats: [
        {
          text:
            cities.length === 1
              ? 'One city saw more of you than any other.'
              : 'Two cities saw more of you than any other.',
          value: String(competitions.length),
          label: `comps ${thisYear(year)}`,
        },
        {
          text: `${list(cities)}${each || `, ${times(count)}`}.`,
          note: `That’s ${total} of your ${competitions.length} comps.`,
          ...beat,
        },
      ],
    },
  ]
}

function sizeScenes(competitions: Competition[]): Scene[] {
  // At one held in several places nobody saw everybody else.
  const sized = competitions.flatMap(({ name, lat, competitors }) =>
    lat === null || competitors === null ? [] : [{ name, competitors }],
  )
  if (sized.length < 2) return []
  const bySize = sized.sort((a, b) => b.competitors - a.competitors)
  const biggest = bySize[0]
  const smallest = bySize[bySize.length - 1]
  if (biggest.competitors === smallest.competitors) return []
  return [
    {
      beats: [
        {
          text: `Your biggest comp: ${biggest.name}. ${number(biggest.competitors)} people.`,
          value: String(biggest.competitors),
          label: 'people at the biggest comp',
        },
        {
          text: `And the smallest: ${smallest.name}. ${number(smallest.competitors)} people.`,
          value: String(smallest.competitors),
          label: 'people at the smallest comp',
        },
      ],
      picture: <Crowd count={biggest.competitors} marked={smallest.competitors} />,
    },
  ]
}

function busiestScenes({ busiest, most_at }: Solves, competitions: Competition[]): Scene[] {
  if (!busiest) return []
  const most = most_at.at(0)
  // Of several competitions with as many solves, the one where nobody did more has more to say.
  const isMost = most?.solves === busiest.solves
  const { competition, solves } = isMost ? most : busiest
  const isOnlyComp = competitions.length === 1
  if (isOnlyComp && !isMost) return []
  const others = most_at.length - 1
  const beat = { value: String(solves), label: `${noun(solves, 'solve')} at one comp` }
  const scenes: Scene[] = [
    {
      beats: [
        {
          text: `You did ${plural(solves, 'solve')} at ${competitions[competition].name}.`,
          ...(!isOnlyComp && { note: 'Your busiest comp of the year.' }),
          ...beat,
        },
        ...(isMost ? [{ text: aboutSharing(most), ...alsoAt(others), ...beat }] : []),
      ],
      picture: <BigValue value={String(solves)} />,
      snug: true,
    },
  ]
  if (most && !isMost) {
    scenes.push({
      beats: [
        {
          text: `And at ${competitions[most.competition].name}, nobody did more than your ${most.solves}.`,
          ...alsoAt(others),
          value: String(most.solves),
          label: 'solves, the most at the comp',
        },
      ],
      picture: <BigValue value={String(most.solves)} />,
      snug: true,
    })
  }
  return scenes
}

function aboutSharing({ sharing }: Most): string {
  if (sharing === 0) return 'More than anybody else there.'
  return `Nobody there did more. ${sharing === 1 ? 'One person' : `${sharing} people`} did as many.`
}

function alsoAt(others: number): { note?: string } {
  if (others === 0) return {}
  return { note: `Same story at ${others === 1 ? 'one other comp' : `${others} other comps`}.` }
}

function countryScenes({ place, of, top }: InCountry, { person, totals, year }: Wrapped): Scene[] {
  const country = countryInText(person.country)
  const beat = { value: String(totals.solves), label: `solves ${thisYear(year)}` }
  return [
    {
      beats: [
        {
          text: `${plural(totals.solves, 'solve')} in the whole year.`,
          ...ofThemDnfs(totals.dnfs),
          ...beat,
        },
        {
          text: `${whoDidMore(place - 1)} from ${country} did more.`,
          note: `Out of the ${number(of)} who competed.`,
          ...beat,
        },
      ],
      picture: <CountryShape iso2={person.iso2} />,
    },
    {
      beats: [
        {
          text: `The ${top.length} people from ${country} with the most solves.`,
          value: String(top[0].solves),
          label: `solves by ${top[0].name}`,
        },
      ],
      picture: (
        <TopList
          of="people"
          rows={top.map(({ id, name, solves }) => ({
            id,
            name,
            value: number(solves),
            score: solves,
          }))}
        />
      ),
    },
  ]
}

/** A DNF counts as a solve here, which people do not expect unless told. */
function ofThemDnfs(dnfs: number): { note?: string } {
  if (dnfs === 0) return {}
  return { note: `${number(dnfs)} of them ${dnfs === 1 ? 'was a DNF' : 'were DNFs'}.` }
}

function whoDidMore(ahead: number): string {
  if (ahead === 0) return 'Nobody'
  return ahead === 1 ? 'Only one person' : `Only ${ahead} people`
}
