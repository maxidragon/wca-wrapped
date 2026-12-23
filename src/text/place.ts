import type { Wrapped } from '../wrapped/format.ts'

type Competition = Wrapped['competitions'][number]

/** Where a competition was, as a sentence starts with it: its city, or its name if it had several. */
export function placeOf({ city, name, lat }: Competition): string {
  return lat === null ? name : city
}
