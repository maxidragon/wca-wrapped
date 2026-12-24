import type { Wrapped } from './format.ts'

type Competition = Wrapped['competitions'][number]

const FEWEST_COMPETITIONS = 2
/** With more cities level at the top, none of them stands out. */
const MOST_CITIES = 2

export interface FavouriteCities {
  cities: string[]
  /** Competitions in each of them. */
  count: number
}

/** The one or two cities with the most competitions of the year. */
export function favouriteCities(competitions: Competition[]): FavouriteCities | null {
  const visits = new Map<string, { city: string; count: number }>()
  for (const { city, iso2, lat } of competitions) {
    if (lat === null) continue
    const key = `${iso2} ${plainName(city)}`
    const visited = visits.get(key) ?? { city, count: 0 }
    visits.set(key, { ...visited, count: visited.count + 1 })
  }
  const count = Math.max(0, ...[...visits.values()].map((visited) => visited.count))
  const cities = [...visits.values()].filter((visited) => visited.count === count)
  if (count < FEWEST_COMPETITIONS || cities.length > MOST_CITIES) return null
  return { cities: cities.map(({ city }) => city), count }
}

/** The WCA has some cities with and without their accents. */
function plainName(city: string): string {
  return city.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}
