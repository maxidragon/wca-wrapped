import { CountryShape } from '../map/CountryShape.tsx'
import { Crowd } from '../page/Crowd.tsx'
import { RankBoard } from '../page/RankBoard.tsx'
import { Story, type Scene, type StoryBeat } from '../page/Story.tsx'
import { TOP } from '../page/top.ts'
import { TopList } from '../page/TopList.tsx'
import { day, month } from '../text/dates.ts'
import { shortEventName } from '../text/events.ts'
import { placeOf } from '../text/place.ts'
import { formatResult, resultName } from '../text/result.ts'
import { countryInText, number, ordinal } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { thisYear } from '../wrapped/years.ts'

type Result = Wrapped['ranks']['results'][number]
type WorldRecord = Wrapped['ranks']['world_records'][number]

/** People in the picture of a hall, of whom the reader is one. */
const AUDIENCE = 48
/** Fewer climbs than this are no top. */
const FEWEST_CLIMBS = 3

export function Ranks({ wrapped }: { wrapped: Wrapped }) {
  const { ranks, competitions, person, year } = wrapped
  const { week, world_records: records } = ranks
  const result = headline(ranks.results)
  const country = countryInText(person.country)
  const scenes: Scene[] = []
  if (result) scenes.push(rankScene(result, { name: person.name, country, year }))
  const climbs = largestClimbs(ranks.results)
  if (climbs.length >= FEWEST_CLIMBS) scenes.push(climbsScene(climbs))
  if (week) {
    const stop = competitions[week.competition]
    const value = formatResult(week.event, 'single', week.value)
    const beat = { value, label: `${shortEventName(week.event)} single, ${placeOf(stop)}` }
    scenes.push({
      beats: [
        { text: `And for one week in ${month(stop.start)}…`, ...beat },
        {
          text: `…nobody from ${country} beat your ${value} ${shortEventName(week.event)} single.`,
          event: week.event,
          note: `${stop.name}, ${day(stop.start)}.`,
          ...beat,
        },
      ],
      picture: <CountryShape iso2={person.iso2} />,
    })
  }
  return (
    <>
      {scenes.length > 0 && <Story color="yellow" scenes={scenes} />}
      {records.length > 0 && <WorldRecords records={records} competitions={competitions} year={year} />}
    </>
  )
}

/** The largest climb, or in a year without one, the best rank there is. */
function headline(results: Result[]): Result | null {
  return (
    largestClimbs(results).at(0)?.result ??
    [...results].sort((a, b) => a.world.now - b.world.now).at(0) ??
    null
  )
}

interface Climb {
  result: Result
  before: number
}

/** The larger climb of each event, largest first, by what is left of the old rank. */
function largestClimbs(results: Result[]): Climb[] {
  const climbs = results
    .flatMap((result) => {
      const { before, now } = result.world
      return before !== null && now < before ? [{ result, before }] : []
    })
    .sort((a, b) => a.result.world.now / a.before - b.result.world.now / b.before)
  const events = climbs.map(({ result }) => result.event)
  return climbs.filter(({ result }, index) => events.indexOf(result.event) === index)
}

function climbsScene(climbs: Climb[]): Scene {
  const top = climbs.slice(0, TOP)
  const [{ result }] = top
  return {
    beats: [
      {
        text: `Your ${top.length} best climbs in the world ranking.`,
        value: String(result.world.now),
        label: `world rank, ${resultName(result.event, result.type)}`,
      },
    ],
    picture: (
      <TopList
        of="events"
        rows={top.map(({ result: { event, type, world }, before }) => ({
          id: event,
          name: resultName(event, type),
          note: `was ${ordinal(before)}`,
          value: ordinal(world.now),
          score: world.now / before,
        }))}
      />
    ),
  }
}

interface RankContext {
  name: string
  /** As a sentence names it. */
  country: string
  year: number
}

function rankScene(result: Result, { name, country, year }: RankContext): Scene {
  const single = resultName(result.event, result.type)
  const { before, now } = result.world
  const label = `world rank, ${single}`
  const climbed = before !== null && now < before
  const beats: StoryBeat[] = climbed
    ? [
        {
          text: `You started ${year} ${ordinal(before)} in the world in ${single}.`,
          event: result.event,
          value: String(before),
          label: `${label}, before`,
        },
        {
          text: `Then you passed ${number(before - now)} ${before - now === 1 ? 'person' : 'people'}.`,
          note: inCountry(result.country, country),
          value: String(now),
          label,
        },
      ]
    : [
        {
          text: `Your ${single} is ${ordinal(now)} in the world.`,
          event: result.event,
          note: inCountry(result.country, country),
          value: String(now),
          label,
        },
      ]
  return { beats, picture: <RankBoard name={name} before={climbed ? before : now} now={now} /> }
}

function inCountry({ before, now }: Result['country'], country: string): string {
  const rank = `${ordinal(now)} in ${country}`
  return before !== null && now < before ? `${rank}, up from ${ordinal(before)}.` : `${rank}.`
}

interface WorldRecordsProps {
  records: WorldRecord[]
  competitions: Wrapped['competitions']
  year: number
}

function WorldRecords({ records, competitions, year }: WorldRecordsProps) {
  const [first, ...others] = records
  const value = formatResult(first.event, first.type, first.value)
  const name = resultName(first.event, first.type)
  const stop = competitions[first.competition]
  return (
    <Story
      color="white"
      scenes={[
        {
          beats: [
            {
              text: `${placeOf(stop)}. ${first.name} gets ${article(value)} ${value} ${name}.`,
              event: first.event,
              value,
              label: `${name}, ${first.name}`,
            },
            {
              text: 'World record. And you were there.',
              note: [`${stop.name}.`, ...otherRecords(others.length, year)].join(' '),
              value,
              label: `${name} world record`,
            },
          ],
          picture: <Crowd count={AUDIENCE} marked={1} />,
        },
      ]}
    />
  )
}

function otherRecords(count: number, year: number): string[] {
  if (count === 0) return []
  return [`You witnessed ${count === 1 ? 'one other WR' : `${count} other WRs`} ${thisYear(year)} as well.`]
}

/** "an 8.21", "an 11.03" and "an 18.40", but "a 28.96". */
function article(value: string): string {
  return /^(8|11(?!\d)|18(?!\d))/.test(value) ? 'an' : 'a'
}
