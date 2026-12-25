import type { Size } from '../page/size.ts'
import type { Wrapped } from '../wrapped/format.ts'
import type { Land } from './land.ts'

type Competition = Wrapped['competitions'][number]

/** Room in pixels around the stops, with the names below them. */
const MARGIN = { side: 34, top: 20, bottom: 46 }
/** A map of less than this many degrees could be without a single border or coast. */
const LEAST_DEGREES = 4
/** With less height than this between the margins, as on a phone on its side, nothing can be read. */
const LEAST_ROOM = 40
/** How far the way between two stops is from a straight line, as a share of its length. */
const BEND = 0.16
/** Less than this between all competitions of a year is no journey. */
const SHORTEST_JOURNEY_KM = 50
/** The outlines are written in hundredths of a degree. */
export const PATH_UNIT = 100

export interface Stop {
  city: string
  isNew: boolean
  x: number
  y: number
  /** The share of the route behind this stop. */
  along: number
}

export interface Trip {
  stops: Stop[]
  /** Pixels for a degree of longitude, and for one of latitude. */
  scale: { x: number; y: number }
  /** Where longitude 0 and latitude 0 are, in pixels. */
  origin: { x: number; y: number }
}

/** Whether the year went far enough for a map. */
export function isJourney({ season }: Wrapped): boolean {
  return season.km > SHORTEST_JOURNEY_KM
}

/** Fits the stops of a year into a map of this size. Null when it has no room or no stops. */
export function planTrip(competitions: Competition[], { width, height }: Size): Trip | null {
  const room = height - MARGIN.top - MARGIN.bottom
  if (room < LEAST_ROOM) return null

  const places = competitions.flatMap(({ city, lat, lon, new_place }) =>
    lat === null || lon === null ? [] : [{ city, lat, lon, isNew: new_place }],
  )
  if (places.length === 0) return null

  const west = westEdge(places.map(({ lon }) => lon))
  const lons = places.map(({ lon }) => (lon < west ? lon + 360 : lon))
  const [left, right] = [Math.min(...lons), Math.max(...lons)]
  const lats = places.map(({ lat }) => lat)
  const [south, north] = [Math.min(...lats), Math.max(...lats)]

  // Degrees of longitude get shorter away from the equator.
  const shrink = Math.cos((((south + north) / 2) * Math.PI) / 180)
  const degree = Math.min(
    (width - 2 * MARGIN.side) / ((right - left) * shrink),
    room / (north - south),
    Math.min(width, height) / LEAST_DEGREES,
  )
  const scale = { x: degree * shrink, y: degree }
  const origin = {
    x: width / 2 - ((left + right) / 2) * scale.x,
    y: (height + MARGIN.top - MARGIN.bottom) / 2 + ((south + north) / 2) * scale.y,
  }

  const points = places.map(({ lat }, index) => ({
    x: origin.x + lons[index] * scale.x,
    y: origin.y - lat * scale.y,
  }))
  const distances = points.map(({ x, y }, index) => {
    const from = points[Math.max(0, index - 1)]
    return Math.hypot(x - from.x, y - from.y)
  })
  const length = sum(distances)
  const stops = places.map(({ city, isNew }, index) => ({
    city,
    isNew,
    ...points[index],
    along: length === 0 ? 0 : sum(distances.slice(0, index + 1)) / length,
  }))
  return { stops, scale, origin }
}

/** Bent a little, so that the way there and the way back are two lines. */
export function route(stops: Stop[]): string {
  const [first, ...others] = stops
  const point = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`
  const bends = others.map(({ x, y }, index) => {
    const from = stops[index]
    const middle = point(
      (from.x + x) / 2 + (y - from.y) * BEND,
      (from.y + y) / 2 - (x - from.x) * BEND,
    )
    return `Q${middle} ${point(x, y)}`
  })
  return `M${point(first.x, first.y)}${bends.join('')}`
}

/** The countries on the map, and how far right the longitude 0 of each one is. */
export function landInView(
  land: Land[],
  { scale, origin }: Trip,
  size: Size,
): { iso2: string | null; path: string; x: number }[] {
  // The map can run past the date line, where the world starts again.
  return [-360, 0, 360].flatMap((shift) => {
    const x = origin.x + shift * scale.x
    return land
      .filter(({ box: [west, south, east, north] }) => {
        const inWidth = x + west * scale.x < size.width && x + east * scale.x > 0
        return inWidth && origin.y - north * scale.y < size.height && origin.y - south * scale.y > 0
      })
      .map(({ iso2, path }) => ({ iso2, path, x }))
  })
}

/** The first longitude east of the widest stretch without a stop, where the world is cut open. */
function westEdge(lons: number[]): number {
  const sorted = [...new Set(lons)].sort((a, b) => a - b)
  const gaps = sorted.map((lon, index) => lon - (sorted[index - 1] ?? sorted[sorted.length - 1] - 360))
  return sorted[gaps.indexOf(Math.max(...gaps))]
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}
