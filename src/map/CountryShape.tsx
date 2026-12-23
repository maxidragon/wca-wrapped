import './country-shape.css'
import { mainland } from './mainland.ts'
import { useLand } from './use-land.ts'

/** Hundredths of a degree, which the outlines are written in, to radians. */
const RADIANS = Math.PI / 180 / 100

/** The outline of one country, filled. */
export function CountryShape({ iso2 }: { iso2: string }) {
  const land = useLand()
  const country = land.find((candidate) => candidate.iso2 === iso2)
  const shape = country ? mainland(country.path) : null
  if (!shape) return null
  const [west, north, east, south] = shape.box
  // A degree of longitude gets shorter away from the equator.
  const narrow = Math.cos(((north + south) / 2) * RADIANS)
  return (
    <svg
      className="country-shape"
      viewBox={`${west * narrow} ${north} ${(east - west) * narrow} ${south - north}`}
      aria-hidden="true"
    >
      <path d={shape.path} transform={`scale(${narrow} 1)`} />
    </svg>
  )
}
