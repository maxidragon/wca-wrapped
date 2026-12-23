import type { ReactNode } from 'react'
import { Face, Reveal } from '../page/Face.tsx'
import { Figure } from '../page/Figure.tsx'
import { roundName, shortEventName } from '../text/events.ts'
import { formatGap, formatResult } from '../text/result.ts'
import { noun, ordinal, times } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import './misses.css'
import { Podium } from './Podium.tsx'

type Year = Wrapped['misses']
type Miss = Year['closest'][number]
type Row = Miss['rows'][number]
type Competitions = Wrapped['competitions']

const MOST_ROWS = 4
const PODIUM = 3

/** The round that was the closest to going the other way. */
export function Misses({ wrapped }: { wrapped: Wrapped }) {
  const { misses, competitions, person } = wrapped
  const closest = misses.closest.at(0)
  if (!closest) return <Luck misses={misses} competitions={competitions} />

  const { value, unit } = formatGap(closest.event, closest.gap)
  const { city } = competitions[closest.competition]
  const round = `${shortEventName(closest.event)} ${roundName(closest)}`
  const ouch = aboutFourths(misses.fourth_places)
  const luck = luckySentence(misses, competitions)
  return (
    <Face color="red" beat={{ value, label: `${unit} short` }}>
      <Reveal>
        <Figure value={value}>
          {unit} off {closest.final ? 'the podium' : 'the next round'}
        </Figure>
      </Reveal>
      <p className="lead">
        {ordinal(closest.place)} in the {round} in {city}.
        {closest.gap === 0 && ' Same average, but they had the better single.'}
      </p>
      <Line miss={closest} personId={person.id} />
      <div className="face-end">
        {(ouch || luck) && (
          <p className="lead">
            {ouch} {luck}
          </p>
        )}
      </div>
    </Face>
  )
}

function aboutFourths(count: number): string | null {
  return count > 1 ? `You came fourth ${times(count)} this year. Ouch.` : null
}

/** The podium with the person beside it, or a table where there is no podium to draw. */
function Line({ miss, personId }: { miss: Miss; personId: string }) {
  const own = miss.rows.find(({ id }) => id === personId)
  const top = podiumOf(miss)
  if (own && top) return <Podium event={miss.event} top={top} beside={own} />
  return (
    <Reveal>
      <Cut miss={miss} personId={personId} />
    </Reveal>
  )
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
    <table className="cut">
      <tbody>
        {rows.map(({ id, name, place, average }, index) => (
          <tr
            key={id}
            className={[index === firstBelow && 'cut-below', id === personId && 'cut-own']
              .filter(Boolean)
              .join(' ')}
          >
            <td>{place}</td>
            <th scope="row">{name}</th>
            <td>{formatResult(miss.event, 'average', average)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** What went well by a little, for a year in which nothing was missed by one. */
function Luck({ misses, competitions }: { misses: Year; competitions: Competitions }) {
  const { win, advance, climb, fourth_places: fourths } = misses
  const ouch = aboutFourths(fourths)
  const face = (value: string, label: string, text: ReactNode) => (
    <Face color="red" beat={{ value, label }}>
      <Reveal>
        <Figure value={value}>{text}</Figure>
      </Reveal>
      {ouch && <p className="lead face-end">{ouch}</p>}
    </Face>
  )
  const close = win ?? advance
  if (close) {
    const { value, unit } = formatGap(close.event, close.gap)
    const { city } = competitions[close.competition]
    const event = shortEventName(close.event)
    if (close.gap === 0) {
      const result = win ? `won ${event}` : `got through the ${event} ${roundName(close)}`
      return face(
        formatResult(close.event, 'average', close.average),
        'the same average',
        `for you and for ${close.other}. You had the better single, so you ${result} in ${city}`,
      )
    }
    const saved = win
      ? `won you ${event} in ${city}`
      : `got you through the ${event} ${roundName(close)} in ${city}`
    return face(value, `${unit} ahead`, `${unit} ${saved}`)
  }
  if (climb) {
    const places = climb.from - climb.to
    return face(
      String(places),
      `${noun(places, 'place')} up in one comp`,
      `${noun(places, 'place')} up from the first round to the final of ${shortEventName(climb.event)} in ${competitions[climb.competition].city}`,
    )
  }
  if (fourths <= 1) return null
  return (
    <Face color="red" beat={{ value: String(fourths), label: 'fourth places' }}>
      <Figure value={String(fourths)}>fourth places. Ouch</Figure>
    </Face>
  )
}

/** One thing that went well, in a sentence. */
function luckySentence({ win, advance, climb }: Year, competitions: Competitions): string | null {
  const close = win ?? advance
  if (close) {
    const { value, unit } = formatGap(close.event, close.gap)
    const event = shortEventName(close.event)
    const result = win ? `won ${event}` : `got through the ${event} ${roundName(close)}`
    const how =
      close.gap === 0
        ? `on a better single than ${close.other}, with the same average`
        : `by ${value} ${unit}`
    return `But you ${result} in ${competitions[close.competition].city} ${how}.`
  }
  if (!climb) return null
  return `But in ${competitions[climb.competition].city} you went from ${ordinal(climb.from)} in the first round of ${shortEventName(climb.event)} to ${ordinal(climb.to)} in the final.`
}
