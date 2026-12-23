import { TripMap } from '../map/TripMap.tsx'
import { EventName } from '../page/EventName.tsx'
import { Face } from '../page/Face.tsx'
import { Intro, type IntroBeat } from '../page/Intro.tsx'
import { Row, Rows } from '../page/Rows.tsx'
import { TakeWithYou } from '../picture/TakeWithYou.tsx'
import { day } from '../text/dates.ts'
import { countryInText, list, number, ordinal, plural } from '../text/words.ts'
import type { Beat } from '../timer/beat.ts'
import type { Wrapped } from '../wrapped/format.ts'
import './season.css'

type Competition = Wrapped['competitions'][number]

/** Less than this between all competitions of a year is no journey. */
const SHORTEST_JOURNEY_KM = 50
const SHORTEST_BREAK_WEEKS = 4
const DAY_MS = 24 * 60 * 60 * 1000
const PODIUM_PLACES = [1, 2, 3]
/** The WCA's codes for a competition in several countries, such as XE. XK is Kosovo. */
const SEVERAL_COUNTRIES = /^X[^K]$/

export function Season({ wrapped }: { wrapped: Wrapped }) {
  const { competitions, season, events, totals } = wrapped
  const travelled = season.km > SHORTEST_JOURNEY_KM
  // Every place of a first year is new, which says nothing.
  const newPlaces = wrapped.first_year ? [] : competitions.filter(({ new_place }) => new_place)
  // A competition in several cities can be the first in its country without being a place.
  const newCountries = wrapped.first_year
    ? []
    : competitions.filter(
        ({ new_country, iso2 }) => new_country && !SEVERAL_COUNTRIES.test(iso2),
      )
  const firstTimes = competitions.filter(
    (competition) => newPlaces.includes(competition) || newCountries.includes(competition),
  )
  const [first] = competitions
  const beat = travelled ? journeyBeat(season.km) : daysBeat(competitions)
  return (
    <>
      {travelled && (
        <Intro color="white" beats={introBeats(season.km, newPlaces, newCountries)}>
          <TripMap
            competitions={competitions}
            newCountries={newCountries.map(({ iso2 }) => iso2)}
          />
        </Intro>
      )}
      <Face color="white" beat={beat}>
        {travelled ? (
          <>
            <h2>
              {plural(competitions.length, 'stop')}, {number(season.km)}&nbsp;km
            </h2>
            <p>{journey(wrapped)}</p>
          </>
        ) : competitions.length === 1 ? (
          <h2>
            {first.city}, {day(first.start)}
          </h2>
        ) : (
          <h2>{plural(competitions.length, 'competition')}</h2>
        )}
        {firstTimes.length > 0 && (
          <>
            <h3>{firstTimes.length === 1 ? 'New place' : 'New places'}</h3>
            <Rows>
              {firstTimes.map((competition) => (
                <Row
                  key={competition.id}
                  label={competition.city}
                  value={day(competition.start)}
                >
                  {newCountries.includes(competition)
                    ? `First competition in ${countryInText(competition.country)}`
                    : competition.country}
                </Row>
              ))}
            </Rows>
            <h3>Every stop</h3>
          </>
        )}
        <Rows>
          {competitions.map((competition) => (
            <StopRow key={competition.id} competition={competition} />
          ))}
        </Rows>
        {totals.podiums > 0 && (
          <>
            <h3>{plural(totals.podiums, 'podium')}</h3>
            <Podiums events={events} />
          </>
        )}
        <TakeWithYou wrapped={wrapped} />
      </Face>
    </>
  )
}

function introBeats(km: number, newPlaces: Competition[], newCountries: Competition[]): IntroBeat[] {
  const journey = { text: 'And this is how far it took you', ...journeyBeat(km) }
  const countries = newCountries.map(({ country }) => countryInText(country))
  const verb = countries.length === 1 ? 'was' : 'were'
  if (newPlaces.length === 0) {
    if (countries.length === 0) return [journey]
    return [
      journey,
      {
        text: capitalized(`${list(countries)} ${verb} new to you`),
        value: String(countries.length),
        label: countries.length === 1 ? 'new country' : 'new countries',
      },
    ]
  }
  return [
    journey,
    {
      text:
        newPlaces.length === 1
          ? `${newPlaces[0].city} was new to you`
          : `${number(newPlaces.length)} of these places were new to you`,
      ...(countries.length > 0 && {
        note: `And so ${verb} ${list(countries)}.`,
      }),
      value: String(newPlaces.length),
      label: newPlaces.length === 1 ? 'new place' : 'new places',
    },
  ]
}

function capitalized(sentence: string): string {
  return sentence.charAt(0).toUpperCase() + sentence.slice(1)
}

function journeyBeat(km: number): Beat {
  return { value: String(km), label: 'km between competitions' }
}

function daysBeat(competitions: Competition[]): Beat {
  const days = competitions
    .map(({ start, end }) => (Date.parse(end) - Date.parse(start)) / DAY_MS + 1)
    .reduce((total, length) => total + length, 0)
  return { value: String(days), label: days === 1 ? 'competition day' : 'competition days' }
}

function journey({ competitions, season }: Wrapped): string {
  const countries = [
    ...new Set(
      competitions
        .filter(({ iso2 }) => !SEVERAL_COUNTRIES.test(iso2))
        .map(({ country }) => countryInText(country)),
    ),
  ]
  const sentences = ['Straight lines from each competition to the next.']
  if (countries.length > 1) sentences.push(`${countries.length} countries: ${list(countries)}.`)
  const pause = season.longest_break
  if (pause && pause.weeks >= SHORTEST_BREAK_WEEKS) {
    const [after, before] = [pause.after, pause.before].map((index) => whereabouts(competitions[index]))
    const where = after === before ? `two competitions in ${after}` : `${after} and ${before}`
    sentences.push(`The longest break was ${plural(pause.weeks, 'week')}, between ${where}.`)
  }
  return sentences.join(' ')
}

/** A competition in several cities has "Multiple cities" for a city, and no coordinates. */
function whereabouts({ city, name, lat }: Competition): string {
  return lat === null ? name : city
}

function StopRow({ competition }: { competition: Competition }) {
  const { city, start, final, records } = competition
  return (
    <Row label={city} value={final && ordinal(final.place)}>
      {day(start)}.
      {final && (
        <>
          {' '}
          Best final: <EventName event={final.event}>.</EventName>
        </>
      )}
      {records > 0 && ` ${plural(records, 'record')}.`}
    </Row>
  )
}

function Podiums({ events }: { events: Wrapped['events'] }) {
  return (
    <table className="podiums">
      <thead>
        <tr>
          <td />
          {PODIUM_PLACES.map((place) => (
            <th key={place} scope="col">
              {ordinal(place)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {events
          .filter(({ podiums }) => podiums.some((count) => count > 0))
          .map(({ event, podiums }) => (
            <tr key={event}>
              <th scope="row">
                <EventName event={event} />
              </th>
              {podiums.map((count, index) => (
                <td key={index}>
                  <span className={count > 0 ? 'podium' : 'podium podium--none'}>{count}</span>
                </td>
              ))}
            </tr>
          ))}
      </tbody>
    </table>
  )
}
