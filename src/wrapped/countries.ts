import type { Wrapped } from './format.ts'

type Competition = Wrapped['competitions'][number]

/** The WCA's codes for a competition in several countries, such as XE. XK is Kosovo. */
const SEVERAL_COUNTRIES = /^X[^K]$/

/** One competition from each country of the year. */
export function countriesVisited(competitions: Competition[]): Competition[] {
  const byCountry = new Map<string, Competition>()
  for (const competition of competitions) {
    const { iso2 } = competition
    if (SEVERAL_COUNTRIES.test(iso2) || byCountry.has(iso2)) continue
    byCountry.set(iso2, competition)
  }
  return [...byCountry.values()]
}

/** The first competition in each country that the person had never competed in. */
export function newCountries({ competitions, first_year }: Wrapped): Competition[] {
  // Every country of a first year is new, which says nothing.
  if (first_year) return []
  return countriesVisited(competitions.filter(({ new_country }) => new_country))
}
