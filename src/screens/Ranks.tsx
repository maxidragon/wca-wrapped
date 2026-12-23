import { CountryShape } from '../map/CountryShape.tsx'
import { Crowd } from '../page/Crowd.tsx'
import { Face, Reveal } from '../page/Face.tsx'
import { Figure } from '../page/Figure.tsx'
import { Intro, type IntroBeat } from '../page/Intro.tsx'
import { RankBoard } from '../page/RankBoard.tsx'
import { day } from '../text/dates.ts'
import { shortEventName } from '../text/events.ts'
import { formatResult, resultName } from '../text/result.ts'
import { countryInText, list, number, ordinal } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'

type Result = Wrapped['ranks']['results'][number]
type WorldRecord = Wrapped['ranks']['world_records'][number]

/** People in the picture of a hall, of whom the reader is one. */
const AUDIENCE = 48
/** More world records than this are a list. */
const MOST_RECORDS = 3

export function Ranks({ wrapped }: { wrapped: Wrapped }) {
  const { ranks, competitions, person } = wrapped
  const { week, world_records: records } = ranks
  const result = headline(ranks.results)
  const country = countryInText(person.country)
  return (
    <>
      {result && <RankIntro result={result} name={person.name} country={country} />}
      {week && (
        <Face
          color="yellow"
          beat={{
            value: formatResult(week.event, 'single', week.value),
            label: `${shortEventName(week.event)} single, ${competitions[week.competition].city}`,
          }}
        >
          <Reveal>
            <Figure value={formatResult(week.event, 'single', week.value)}>
              {shortEventName(week.event)} single. Nobody from {country} was faster that week
            </Figure>
          </Reveal>
          <p className="lead">
            {competitions[week.competition].name}, {day(competitions[week.competition].start)}.
          </p>
          <Reveal end>
            <CountryShape iso2={person.iso2} />
          </Reveal>
        </Face>
      )}
      {records.length > 0 && <WorldRecords records={records} competitions={competitions} />}
    </>
  )
}

/** The largest climb, as a share of the old rank. In a year without one, the best rank there is. */
function headline(results: Result[]): Result | null {
  const share = ({ world: { before, now } }: Result) => (before === null ? 1 : now / before)
  const [climbed] = results.filter((result) => share(result) < 1).sort((a, b) => share(a) - share(b))
  return climbed ?? [...results].sort((a, b) => a.world.now - b.world.now).at(0) ?? null
}

interface RankIntroProps {
  result: Result
  name: string
  /** As a sentence names it. */
  country: string
}

function RankIntro({ result, name, country }: RankIntroProps) {
  const single = resultName(result.event, result.type)
  const { before, now } = result.world
  const label = `world rank, ${single}`
  const climbed = before !== null && now < before
  const beats: IntroBeat[] = climbed
    ? [
        {
          text: `Your ${single} was ${ordinal(before)} in the world`,
          value: String(before),
          label: `${label}, before`,
        },
        {
          text: `Then you passed ${number(before - now)} ${before - now === 1 ? 'person' : 'people'}`,
          note: inCountry(result.country, country),
          value: String(now),
          label,
        },
      ]
    : [
        {
          text: `Your ${single} is ${ordinal(now)} in the world`,
          note: inCountry(result.country, country),
          value: String(now),
          label,
        },
      ]
  return (
    <Intro color="yellow" beats={beats}>
      <RankBoard name={name} before={climbed ? before : now} now={now} />
    </Intro>
  )
}

function inCountry({ before, now }: Result['country'], country: string): string {
  const rank = `${ordinal(now)} in ${country}`
  return before !== null && now < before ? `${rank}, up from ${ordinal(before)}.` : `${rank}.`
}

interface WorldRecordsProps {
  records: WorldRecord[]
  competitions: Wrapped['competitions']
}

function WorldRecords({ records, competitions }: WorldRecordsProps) {
  const [first, ...others] = records.slice(0, MOST_RECORDS)
  const value = formatResult(first.event, first.type, first.value)
  const name = resultName(first.event, first.type)
  const seen = others.map(
    ({ event, type, value: other, name: holder }) =>
      `${holder}’s ${formatResult(event, type, other)} ${resultName(event, type)}`,
  )
  const place = `At ${competitions[first.competition].name}.`
  return (
    <Intro
      color="white"
      beats={[
        {
          text: `${first.name} got ${article(value)} ${value} ${name}`,
          value,
          label: `${name}, ${first.name}`,
        },
        {
          text: 'World record. And you were there.',
          note: seen.length > 0 ? `${place} You also saw ${list(seen)}.` : place,
          value,
          label: `${name} world record`,
        },
      ]}
    >
      <Crowd count={AUDIENCE} marked={1} />
    </Intro>
  )
}

/** "an 8.21", "an 11.03" and "an 18.40", but "a 28.96". */
function article(value: string): string {
  return /^(8|11(?!\d)|18(?!\d))/.test(value) ? 'an' : 'a'
}
