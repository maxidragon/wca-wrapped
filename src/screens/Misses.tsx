import { BigValue } from '../page/BigValue.tsx'
import { Story, type Scene, type StoryBeat } from '../page/Story.tsx'
import { roundName, shortEventName } from '../text/events.ts'
import { placeOf } from '../text/place.ts'
import { formatGap, formatResult } from '../text/result.ts'
import { noun, ordinal, subject, times } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { thisYear } from '../wrapped/years.ts'
import './misses.css'
import { Podium, type Finisher } from './Podium.tsx'

type Year = Wrapped['misses']
type Miss = Year['closest'][number]
type Row = Miss['rows'][number]
type Competitions = Wrapped['competitions']

const MOST_ROWS = 4
const PODIUM = 3

/** The round that was the closest to going the other way, and one that did. */
export function Misses({ wrapped }: { wrapped: Wrapped }) {
  const { misses, competitions, person, year } = wrapped
  const closest = misses.closest.at(0)
  const scenes = closest
    ? [missScene(closest, wrapped, person.id), ...consolationScenes(misses, competitions)]
    : luckScenes(misses, competitions, year)
  return scenes.length > 0 && <Story color="red" scenes={scenes} />
}

/** The result to beat, the person's own, and only then how little was missing. */
function missScene(miss: Miss, { misses, competitions, year }: Wrapped, personId: string): Scene {
  const { event, final, gap } = miss
  const round = `${shortEventName(event)} ${roundName(miss)}`
  const result = (average: number) => formatResult(event, 'average', average)
  const { value, unit } = formatGap(event, gap)
  const fourths = aboutFourths(misses.fourth_places, year)
  return {
    beats: [
      {
        text: `${placeOf(competitions[miss.competition])}, ${round}. ${final ? 'Last on the podium' : 'Last one through'}: ${result(miss.cut_average)}.`,
        event,
        value: result(miss.cut_average),
        label: `${ordinal(miss.cut)} place`,
      },
      {
        text: gap === 0 ? `You: ${result(miss.average)} too.` : `You: ${result(miss.average)}.`,
        value: result(miss.average),
        label: `${ordinal(miss.place)} place`,
      },
      {
        text:
          gap === 0
            ? `Same average. ${subject(lastThrough(miss)?.gender ?? null)} had the better single.`
            : `${value} ${unit}. That’s all it was.`,
        ...(fourths && { note: fourths }),
        value,
        label: `${unit} short`,
      },
    ],
    picture: <Line miss={miss} personId={personId} />,
  }
}

/** Whose result there was to beat. */
function lastThrough({ rows, cut }: Miss): Row | undefined {
  return rows.findLast(({ place }) => place === cut)
}

function aboutFourths(count: number, year: number): string | null {
  return count > 1 ? `You came fourth ${times(count)} ${thisYear(year)}. Ouch.` : null
}

/** The podium with the person beside it, or a table where there is no podium to draw. */
function Line({ miss, personId }: { miss: Miss; personId: string }) {
  const own = miss.rows.find(({ id }) => id === personId)
  const top = podiumOf(miss)
  if (own && top) {
    const finisher = (row: Row): Finisher => ({
      ...row,
      result: formatResult(miss.event, 'average', row.average),
    })
    return <Podium top={top.map(finisher)} beside={finisher(own)} />
  }
  return <Cut miss={miss} personId={personId} />
}

/** The three on the podium, or null when a place was shared or is not known. */
function podiumOf({ final, cut, rows }: Miss): Row[] | null {
  if (!final || cut !== PODIUM) return null
  const top = rows.filter(({ place }) => place <= PODIUM)
  const places = new Set(top.map(({ place }) => place))
  return top.length === PODIUM && places.size === PODIUM ? top : null
}

/** The people around the line between those who made it and those who did not. */
function Cut({ miss, personId }: { miss: Miss; personId: string }) {
  const own = miss.rows.findIndex(({ id }) => id === personId)
  const start = Math.max(0, Math.min(own + 1, miss.rows.length) - MOST_ROWS)
  const rows = miss.rows.slice(start, start + MOST_ROWS)
  const firstBelow = rows.findIndex(({ place }) => place > miss.cut)
  return (
    <ol className="cut" aria-hidden="true">
      {rows.map(({ id, name, place, average }, index) => (
        <li
          key={id}
          className={[index === firstBelow && 'cut-below', id === personId && 'cut-own']
            .filter(Boolean)
            .join(' ')}
        >
          <b>{place}</b>
          <span>{name}</span>
          <b>{formatResult(miss.event, 'average', average)}</b>
        </li>
      ))}
    </ol>
  )
}

/** What went the person's way by a little, after what did not. */
function consolationScenes(misses: Year, competitions: Competitions): Scene[] {
  const beat = luckyBeat(misses, competitions)
  return beat ? [{ beats: [{ ...beat, text: `It goes both ways, though. ${beat.text}` }] }] : []
}

/** The same for a year in which nothing was missed by a little. */
function luckScenes(misses: Year, competitions: Competitions, year: number): Scene[] {
  const fourths = misses.fourth_places
  const note = aboutFourths(fourths, year)
  const beat = luckyBeat(misses, competitions)
  if (beat) {
    return [
      {
        beats: [{ ...beat, ...(note && { note }) }],
        picture: <BigValue value={beat.value} />,
        snug: true,
      },
    ]
  }
  if (fourths <= 1) return []
  return [
    {
      beats: [
        {
          text: `You came fourth. ${times(fourths)}. Ouch.`,
          value: String(fourths),
          label: 'fourth places',
        },
      ],
    },
  ]
}

function luckyBeat({ win, advance, climb }: Year, competitions: Competitions): StoryBeat | null {
  const close = win ?? advance
  if (close) {
    const { value, unit } = formatGap(close.event, close.gap)
    const event = shortEventName(close.event)
    const result = win ? `won ${event}` : `got through the ${event} ${roundName(close)}`
    const how =
      close.gap === 0
        ? `with the same average as ${close.other} and a better single`
        : `by ${value} ${unit}`
    return {
      text: `${placeOf(competitions[close.competition])}. You ${result} ${how}.`,
      event: close.event,
      value,
      label: `${unit} ahead`,
    }
  }
  if (!climb) return null
  const places = climb.from - climb.to
  return {
    text: `${placeOf(competitions[climb.competition])}. ${ordinal(climb.from)} in the first round of ${shortEventName(climb.event)}, ${ordinal(climb.to)} in the final.`,
    event: climb.event,
    value: String(places),
    label: `${noun(places, 'place')} up in one comp`,
  }
}
