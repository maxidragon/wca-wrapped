import type { ReactNode } from 'react'
import { Face, Reveal } from '../page/Face.tsx'
import { Figure } from '../page/Figure.tsx'
import { roundName, shortEventName } from '../text/events.ts'
import { formatGap, formatResult } from '../text/result.ts'
import { noun, ordinal } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import './misses.css'

type Year = Wrapped['misses']
type Miss = Year['closest'][number]
type Competitions = Wrapped['competitions']

const MOST_ROWS = 4

/** The round that was the closest to going the other way. */
export function Misses({ wrapped }: { wrapped: Wrapped }) {
  const { misses, competitions, person } = wrapped
  const closest = misses.closest.at(0)
  if (!closest) return <Luck misses={misses} competitions={competitions} />

  const { value, unit } = formatGap(closest.event, closest.gap)
  const { city } = competitions[closest.competition]
  const luck = luckySentence(misses, competitions)
  return (
    <Face color="red" beat={{ value, label: `${unit} short` }}>
      <Reveal>
        <Figure value={value}>
          {unit} short of {closest.final ? 'the podium' : 'the next round'} in {city}
        </Figure>
      </Reveal>
      <Reveal>
        <Cut miss={closest} personId={person.id} />
        {closest.gap === 0 && (
          <p>The averages were the same, so the best solve decided, and yours was slower.</p>
        )}
      </Reveal>
      <div className="face-end">
        <Fourths count={misses.fourth_places} />
        {luck && <p className="lead">{luck}</p>}
      </div>
    </Face>
  )
}

function Fourths({ count }: { count: number }) {
  if (count <= 1) return null
  return <p className="lead">You finished fourth in {count} finals.</p>
}

/** The people around the line between those who made it and those who did not. */
function Cut({ miss, personId }: { miss: Miss; personId: string }) {
  const own = miss.rows.findIndex(({ id }) => id === personId)
  const start = Math.max(0, Math.min(own + 1, miss.rows.length) - MOST_ROWS)
  const rows = miss.rows.slice(start, start + MOST_ROWS)
  const firstBelow = rows.findIndex(({ place }) => place > miss.cut)
  return (
    <table className="cut">
      <caption>
        {shortEventName(miss.event)} {roundName(miss)}
      </caption>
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
  const face = (value: string, label: string, text: ReactNode) => (
    <Face color="red" beat={{ value, label }}>
      <Reveal>
        <Figure value={value}>{text}</Figure>
      </Reveal>
      <div className="face-end">
        <Fourths count={fourths} />
      </div>
    </Face>
  )
  const close = win ?? advance
  if (close) {
    const { value, unit } = formatGap(close.event, close.gap)
    const { city } = competitions[close.competition]
    const event = shortEventName(close.event)
    const result = win
      ? `won ${event} in ${city}`
      : `got through the ${event} ${roundName(close)} in ${city}`
    if (close.gap === 0) {
      return face(
        formatResult(close.event, 'average', close.average),
        'the same average',
        `was also ${close.other}’s average, but your best solve was faster and you ${result}`,
      )
    }
    return face(value, `${unit} ahead`, `${unit} was how close it was when you ${result}`)
  }
  if (climb) {
    const places = climb.from - climb.to
    return face(
      String(places),
      `${noun(places, 'place')} up in one competition`,
      `${noun(places, 'place')} up between the first round and the final of ${shortEventName(climb.event)} in ${competitions[climb.competition].city}`,
    )
  }
  if (fourths <= 1) return null
  return (
    <Face color="red" beat={{ value: String(fourths), label: 'fourth places in a final' }}>
      <Figure value={String(fourths)}>finals you finished in fourth place</Figure>
    </Face>
  )
}

/** One thing that went well, in a sentence. */
function luckySentence({ win, advance, climb }: Year, competitions: Competitions): string | null {
  if (win) {
    const { value, unit } = formatGap(win.event, win.gap)
    const won = `In ${competitions[win.competition].city} you won ${shortEventName(win.event)}`
    return win.gap === 0
      ? `${won} with the same average as ${win.other}, because your best solve was faster.`
      : `${won} by ${value} ${unit}, ahead of ${win.other}.`
  }
  if (advance) {
    const { value, unit } = formatGap(advance.event, advance.gap)
    const through = `In ${competitions[advance.competition].city} you got through the ${shortEventName(advance.event)} ${roundName(advance)}`
    return advance.gap === 0
      ? `${through} with the same average as ${advance.other}, because your best solve was faster.`
      : `${through} by ${value} ${unit}.`
  }
  if (!climb) return null
  return `In ${competitions[climb.competition].city} you went from ${ordinal(climb.from)} in the first round of ${shortEventName(climb.event)} to ${ordinal(climb.to)} in the final.`
}
