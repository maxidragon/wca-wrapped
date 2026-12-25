import { placeLabels } from '../../map/labels.ts'
import type { Land } from '../../map/land.ts'
import { isJourney, landInView, PATH_UNIT, planTrip, route, type Trip } from '../../map/trip.ts'
import type { FaceColor } from '../../page/Face.tsx'
import type { Size } from '../../page/size.ts'
import { countryInText, list } from '../../text/words.ts'
import { newCountries } from '../../wrapped/countries.ts'
import type { Wrapped } from '../../wrapped/format.ts'
import {
  BLACK,
  CAPITAL,
  drawFitted,
  drawHeader,
  drawSticker,
  drawTimer,
  EDGE,
  FACES,
  font,
  GAP,
  INSET,
  RADIUS,
  TIMER,
  WIDTH,
  type Context,
} from '../paint.ts'
import type { Card } from './card.ts'

type Competition = Wrapped['competitions'][number]

const HEADER = 440
const TOP = EDGE + HEADER + GAP
/** Says which countries are in colour. */
const LEGEND = { height: 120, size: 46, smallest: 32, weight: 700 }
/** The map is planned at the size it has on a phone and drawn this much larger. */
const ZOOM = 2.4
/** Smaller than on the page, where they come one by one: a full year has many in one region. */
const SQUARE = 11
const SEA = '#fff'
const LAND = '#e4e8e6'

/** The map of the page: the way from each competition to the next, and the new countries. */
export const mapCard: Card = {
  name: 'Map',
  fits: (wrapped) => isJourney(wrapped) && planTrip(wrapped.competitions, sizeOf(0)) !== null,
  draw: (context, wrapped, { color, land }) => {
    const { person, year, competitions, season } = wrapped
    const fresh = newCountries(wrapped)
    // A white country would not show on the map, and the page has them in yellow.
    const mark = color === 'white' ? 'yellow' : color
    const legend = fresh.length > 0 ? LEGEND.height + GAP : 0
    drawHeader(context, color, { name: person.name, title: `${year} on the map`, height: HEADER })
    drawMap(context, land, competitions, {
      size: sizeOf(legend),
      marked: fresh.map(({ iso2 }) => iso2),
      mark,
    })
    if (legend > 0) drawLegend(context, mark, fresh)
    drawTimer(context, { value: String(season.km), label: 'km between competitions' })
  },
}

/** The size at which the map is planned, above a legend of this height. */
function sizeOf(legend: number): Size {
  return { width: WIDTH / ZOOM, height: (TIMER.top - GAP - legend - TOP) / ZOOM }
}

interface Look {
  size: Size
  /** Codes of the countries in colour. */
  marked: string[]
  mark: FaceColor
}

function drawMap(context: Context, land: Land[], competitions: Competition[], look: Look): void {
  const { size } = look
  const trip = planTrip(competitions, size)
  if (!trip) return
  context.save()
  context.translate(EDGE, TOP)
  context.scale(ZOOM, ZOOM)
  context.beginPath()
  context.roundRect(0, 0, size.width, size.height, RADIUS / ZOOM)
  context.clip()
  context.fillStyle = SEA
  context.fillRect(0, 0, size.width, size.height)
  drawLand(context, land, trip, look)
  drawTrip(context, trip, size)
  context.restore()
}

function drawLand(context: Context, land: Land[], trip: Trip, { size, marked, mark }: Look): void {
  const { scale, origin } = trip
  context.strokeStyle = SEA
  context.lineJoin = 'round'
  for (const { iso2, path, x } of landInView(land, trip, size)) {
    const outline = new Path2D(path)
    context.save()
    context.translate(x, origin.y)
    context.scale(scale.x / PATH_UNIT, scale.y / PATH_UNIT)
    context.fillStyle = iso2 !== null && marked.includes(iso2) ? FACES[mark].face : LAND
    context.fill(outline)
    context.lineWidth = PATH_UNIT / scale.y
    context.stroke(outline)
    context.restore()
  }
}

function drawTrip(context: Context, trip: Trip, size: Size): void {
  context.strokeStyle = BLACK
  context.lineWidth = 1.75
  context.stroke(new Path2D(route(trip.stops)))

  context.fillStyle = BLACK
  context.strokeStyle = SEA
  context.lineWidth = 1.5
  for (const { x, y } of trip.stops) {
    context.beginPath()
    context.roundRect(x - SQUARE / 2, y - SQUARE / 2, SQUARE, SQUARE, SQUARE * 0.18)
    context.fill()
    context.stroke()
  }

  context.font = font(750, 17)
  context.textAlign = 'center'
  context.lineWidth = 4
  for (const { text, x, y, line } of placeLabels(trip.stops, size)) {
    // On a still picture a name far from its square only gets in the way.
    if (line) continue
    context.strokeText(text, x, y)
    context.fillText(text, x, y)
  }
}

/** Names as many countries as there is room for, in a sticker of the colour they have on the map. */
function drawLegend(context: Context, color: FaceColor, countries: Competition[]): void {
  const { height, size, smallest, weight } = LEGEND
  const top = TIMER.top - GAP - height
  drawSticker(context, color, { x: EDGE, y: top, width: WIDTH, height })
  const width = WIDTH - 2 * INSET
  const names = countries.map(({ country }) => countryInText(country))
  context.font = font(weight, smallest)
  let shown = names.length
  while (shown > 1 && context.measureText(legendOf(names, shown)).width > width) shown -= 1
  const y = top + (height + CAPITAL * size) / 2
  drawFitted(context, legendOf(names, shown), { x: EDGE + INSET, y, size, weight, width })
}

/** "New: Brazil, Chile and 3 more". */
function legendOf(names: string[], shown: number): string {
  const rest = names.length - shown
  return `New: ${list(rest === 0 ? names : [...names.slice(0, shown), `${rest} more`])}`
}
