import type { Size } from '../page/size.ts'
import type { Wrapped } from '../wrapped/format.ts'

type Competition = Wrapped['competitions'][number]

/** Room in pixels around the stops, with the names below them. */
const MARGIN = { side: 34, top: 20, bottom: 46 }
/** A map of less than this many degrees could be without a single border or coast. */
const LEAST_DEGREES = 4
/** With less height than this between the margins, as on a phone on its side, nothing can be read. */
const LEAST_ROOM = 40
const LABEL = { letter: 9.5, height: 21, below: 13, edge: 8 }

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

/** The first longitude east of the widest stretch without a stop, where the world is cut open. */
function westEdge(lons: number[]): number {
  const sorted = [...new Set(lons)].sort((a, b) => a - b)
  const gaps = sorted.map((lon, index) => lon - (sorted[index - 1] ?? sorted[sorted.length - 1] - 360))
  return sorted[gaps.indexOf(Math.max(...gaps))]
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

export interface Label {
  text: string
  /** The middle of the text, and its baseline. */
  x: number
  y: number
  along: number
  isNew: boolean
}

/** The names of the places, without those that would cover another. The new ones go first. */
export function placeLabels(stops: Stop[], width: number): Label[] {
  const boxes: { left: number; right: number; top: number }[] = []
  const newFirst = [...stops].sort((a, b) => Number(b.isNew) - Number(a.isNew))
  return newFirst.flatMap(({ city, isNew, x, y, along }) => {
    const half = (city.length * LABEL.letter) / 2
    const middle = Math.max(half + LABEL.edge, Math.min(width - half - LABEL.edge, x))
    const box = { left: middle - half, right: middle + half, top: y + LABEL.below }
    const covers = boxes.some(
      ({ left, right, top }) =>
        box.left < right && left < box.right && Math.abs(box.top - top) < LABEL.height,
    )
    if (covers) return []
    boxes.push(box)
    return [{ text: city, x: middle, y: box.top + 14, along, isNew }]
  })
}
