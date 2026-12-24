import { TripMap } from '../map/TripMap.tsx'
import { Story, type StoryBeat } from '../page/Story.tsx'
import { durationInWords } from '../text/duration.ts'
import { countryInText, list, noun, number } from '../text/words.ts'
import { newCountries } from '../wrapped/countries.ts'
import type { Wrapped } from '../wrapped/format.ts'

type Competition = Wrapped['competitions'][number]

/** Less than this between all competitions of a year is no journey. */
const SHORTEST_JOURNEY_KM = 50

/** The year on a map, for somebody who went anywhere. */
export function Season({ wrapped }: { wrapped: Wrapped }) {
  const { competitions, season } = wrapped
  if (season.km <= SHORTEST_JOURNEY_KM) return null
  // Every place of a first year is new, which says nothing.
  const newPlaces = wrapped.first_year ? [] : competitions.filter(({ new_place }) => new_place)
  // A competition in several cities can be the first in its country without being a place.
  const firstTimes = newCountries(wrapped)
  const beats = [...journeyBeats(wrapped), ...newBeats(newPlaces, firstTimes)]
  return (
    <Story
      color="white"
      scenes={[
        {
          beats,
          picture: (
            <TripMap
              competitions={competitions}
              newCountries={firstTimes.map(({ iso2 }) => iso2)}
            />
          ),
        },
      ]}
    />
  )
}

function journeyBeats({ season, totals, competitions }: Wrapped): StoryBeat[] {
  const solving = durationInWords(totals.time)
  return [
    {
      text: 'So, where did all this happen?',
      value: String(competitions.length),
      label: noun(competitions.length, 'comp'),
    },
    {
      text: `${number(season.km)}\u00a0km from comp to comp.`,
      note: solving ? `As the crow flies. All for ${solving} of solving.` : 'As the crow flies.',
      value: String(season.km),
      label: 'km between comps',
    },
  ]
}

function newBeats(newPlaces: Competition[], firstTimes: Competition[]): StoryBeat[] {
  const countries = firstTimes.map(({ country }) => countryInText(country))
  if (newPlaces.length === 0) {
    if (countries.length === 0) return []
    return [
      {
        text: `You’d never competed in ${list(countries)} before.`,
        value: String(countries.length),
        label: countries.length === 1 ? 'new country' : 'new countries',
      },
    ]
  }
  return [
    {
      text:
        newPlaces.length === 1
          ? `You’d never competed in ${newPlaces[0].city} before.`
          : `You’d never competed in ${number(newPlaces.length)} of these cities before.`,
      ...(countries.length > 0 && { note: `Also your first time in ${list(countries)}.` }),
      value: String(newPlaces.length),
      label: newPlaces.length === 1 ? 'new city' : 'new cities',
    },
  ]
}
