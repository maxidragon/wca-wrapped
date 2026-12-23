import { TripMap } from '../map/TripMap.tsx'
import { Intro, type IntroBeat } from '../page/Intro.tsx'
import { countryInText, list, number } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'

type Competition = Wrapped['competitions'][number]

/** Less than this between all competitions of a year is no journey. */
const SHORTEST_JOURNEY_KM = 50
/** More countries than this are counted, not named. */
const MOST_NAMED = 5
/** The WCA's codes for a competition in several countries, such as XE. XK is Kosovo. */
const SEVERAL_COUNTRIES = /^X[^K]$/

/** The year on a map, for somebody who went anywhere. */
export function Season({ wrapped }: { wrapped: Wrapped }) {
  const { competitions, season } = wrapped
  if (season.km <= SHORTEST_JOURNEY_KM) return null
  // Every place of a first year is new, which says nothing.
  const newPlaces = wrapped.first_year ? [] : competitions.filter(({ new_place }) => new_place)
  // A competition in several cities can be the first in its country without being a place.
  const newCountries = wrapped.first_year
    ? []
    : competitions.filter(({ new_country, iso2 }) => new_country && !SEVERAL_COUNTRIES.test(iso2))
  const beats = [journeyBeat(wrapped), ...newBeats(newPlaces, newCountries)]
  return (
    <Intro color="white" beats={beats}>
      <TripMap competitions={competitions} newCountries={newCountries.map(({ iso2 }) => iso2)} />
    </Intro>
  )
}

function journeyBeat({ competitions, season }: Wrapped): IntroBeat {
  const countries = [
    ...new Set(
      competitions
        .filter(({ iso2 }) => !SEVERAL_COUNTRIES.test(iso2))
        .map(({ country }) => countryInText(country)),
    ),
  ]
  const through =
    countries.length > MOST_NAMED ? `${countries.length} countries` : list(countries)
  return {
    text: `${number(season.km)}\u00a0km between your competitions`,
    note:
      countries.length > 1
        ? `In straight lines from each one to the next, through ${through}.`
        : 'In straight lines from each one to the next.',
    value: String(season.km),
    label: 'km between competitions',
  }
}

function newBeats(newPlaces: Competition[], newCountries: Competition[]): IntroBeat[] {
  const countries = newCountries.map(({ country }) => countryInText(country))
  const verb = countries.length === 1 ? 'was' : 'were'
  if (newPlaces.length === 0) {
    if (countries.length === 0) return []
    return [
      {
        text: capitalized(`${list(countries)} ${verb} new to you`),
        value: String(countries.length),
        label: countries.length === 1 ? 'new country' : 'new countries',
      },
    ]
  }
  return [
    {
      text:
        newPlaces.length === 1
          ? `${newPlaces[0].city} was new to you`
          : `${number(newPlaces.length)} of the cities were new to you`,
      ...(countries.length > 0 && { note: `So ${verb} ${list(countries)}.` }),
      value: String(newPlaces.length),
      label: newPlaces.length === 1 ? 'new city' : 'new cities',
    },
  ]
}

function capitalized(sentence: string): string {
  return sentence.charAt(0).toUpperCase() + sentence.slice(1)
}
