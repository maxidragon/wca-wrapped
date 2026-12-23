/** One country, as `dev/land.ts` writes it. */
export interface Land {
  /** Null for a territory without a code. */
  iso2: string | null
  /** West, south, east and north, in degrees. East can be past 180. */
  box: [number, number, number, number]
  /** An SVG path in hundredths of a degree, north up. */
  path: string
}
