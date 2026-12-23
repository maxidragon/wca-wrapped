import { Face } from '../page/Face.tsx'
import { Intro } from '../page/Intro.tsx'
import { Row, Rows } from '../page/Rows.tsx'
import { eventName, roundName } from '../text/events.ts'
import { formatGap, formatResult } from '../text/result.ts'
import { ordinal, plural, times } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import './misses.css'

type Year = Wrapped['misses']
type Miss = Year['closest'][number]
type Competitions = Wrapped['competitions']

export function Misses({ wrapped }: { wrapped: Wrapped }) {
  const { misses, competitions, person } = wrapped
  const [closest, ...others] = misses.closest
  const ways = <Ways misses={misses} competitions={competitions} />
  if (!closest) {
    const fourths = misses.fourth_places
    if (!misses.win && !misses.advance && !misses.climb) {
      if (fourths <= 1) return null
      return (
        <Face color="red" beat={{ value: String(fourths), label: 'fourth places in a final' }}>
          <h2>Fourth in a final {times(fourths)}</h2>
        </Face>
      )
    }
    return (
      <Face color="red" beat={waysBeat(misses)}>
        <h2>These went your way</h2>
        {ways}
        <Fourths count={fourths} />
      </Face>
    )
  }
  const { value, unit } = formatGap(closest.event, closest.gap)
  const beat = { value, label: closest.gap === 0 ? 'the same average' : `${unit} short` }
  const cutAverage = formatResult(closest.event, 'average', closest.cut_average)
  return (
    <>
      <Intro
        color="red"
        beats={[
          {
            text: `One ${closest.final ? 'podium' : 'round'} got away ${byHowMuch(closest)}`,
            ...beat,
          },
        ]}
      >
        <div className="near">
          <em>
            {ordinal(closest.cut)} place, {cutAverage}
          </em>
          <i>{formatResult(closest.event, 'average', closest.average)}</i>
        </div>
      </Intro>
      <Face color="red" beat={beat}>
        <h2>{missHeading(closest, competitions)}</h2>
        <p className="lead">
          {eventRound(closest)}: {formatResult(closest.event, 'average', closest.average)}, and{' '}
          {ordinal(closest.cut)} place had{' '}
          {closest.gap === 0 ? 'the same average with a faster best solve' : cutAverage}.
        </p>
        <Cut miss={closest} personId={person.id} />
        {others.length > 0 && (
          <>
            <h3>Closest in other events</h3>
            <Rows>
              {others.map((miss) => {
                const gap = formatGap(miss.event, miss.gap)
                return (
                  <Row
                    key={miss.event}
                    label={eventRound(miss)}
                    value={miss.gap === 0 ? 'On a tie' : gap.value}
                  >
                    {missHeading(miss, competitions)}
                  </Row>
                )
              })}
            </Rows>
          </>
        )}
        <Fourths count={misses.fourth_places} />
        {(misses.win || misses.advance || misses.climb) && (
          <>
            <h3>These went your way</h3>
            {ways}
          </>
        )}
      </Face>
    </>
  )
}

function Fourths({ count }: { count: number }) {
  if (count <= 1) return null
  return <p className="lead fourths">Fourth in a final {times(count)} this year.</p>
}

function byHowMuch({ event, gap }: Miss): string {
  if (gap === 0) return 'on a tie'
  const { value, unit } = formatGap(event, gap)
  return `by ${value} ${unit}`
}

function eventRound(round: { event: string; round: number; final: boolean }): string {
  return `${eventName(round.event)} ${roundName(round)}`
}

function missHeading({ competition, place, cut, final }: Miss, competitions: Competitions): string {
  const finish = `${ordinal(place)} in ${competitions[competition].city}.`
  return final
    ? `${finish} The podium ends at ${ordinal(cut)}.`
    : `${finish} ${ordinal(cut)} went through.`
}

/** The people around the line between those who made it and those who did not. */
function Cut({ miss, personId }: { miss: Miss; personId: string }) {
  const firstBelow = miss.rows.findIndex(({ place }) => place > miss.cut)
  return (
    <ol className="cut">
      {miss.rows.map(({ id, name, place, average }, index) => (
        <li key={id} className={index === firstBelow ? 'cut-below' : undefined}>
          {index === firstBelow && (
            <small>{miss.final ? 'Podium' : 'Next round'} above this line</small>
          )}
          <div className={id === personId ? 'cut-row cut-own' : 'cut-row'}>
            <span>{place}</span>
            <span>{name}</span>
            <b>{formatResult(miss.event, 'average', average)}</b>
          </div>
        </li>
      ))}
    </ol>
  )
}

function Ways({ misses: { win, advance, climb }, competitions }: { misses: Year; competitions: Competitions }) {
  return (
    <Rows>
      {win && (
        <Row
          label={win.gap === 0 ? 'Won on a tie' : 'Won by'}
          value={win.gap === 0 ? formatResult(win.event, 'average', win.average) : formatGap(win.event, win.gap).value}
        >
          {eventName(win.event)} in {competitions[win.competition].city},{' '}
          {win.gap === 0
            ? `the same average as ${win.other}. Your best solve was faster.`
            : `ahead of ${win.other}.`}
        </Row>
      )}
      {advance && (
        <Row
          label={advance.gap === 0 ? 'Went through on a tie' : 'Went through by'}
          value={
            advance.gap === 0
              ? formatResult(advance.event, 'average', advance.average)
              : formatGap(advance.event, advance.gap).value
          }
        >
          {eventRound(advance)} in {competitions[advance.competition].city},{' '}
          {ordinal(advance.place)} with {plural(advance.cut, 'place')}.
          {advance.gap === 0 &&
            ` ${advance.other} had the same average and went out in ${ordinal(advance.other_place)}. Your best solve was faster.`}
        </Row>
      )}
      {climb && (
        <Row label="Climbed" value={`${ordinal(climb.from)} → ${ordinal(climb.to)}`}>
          {eventName(climb.event)} in {competitions[climb.competition].city}, from the first round to
          the final.
        </Row>
      )}
    </Rows>
  )
}

function waysBeat({ win, advance, climb }: Year): { value: string; label: string } {
  const close = win ?? advance
  if (close) {
    const { value, unit } = formatGap(close.event, close.gap)
    return {
      value,
      label: close.gap === 0 ? 'the same average' : `${unit} ${win ? 'ahead' : 'to spare'}`,
    }
  }
  return { value: String(climb ? climb.from - climb.to : 0), label: 'places up in one competition' }
}
