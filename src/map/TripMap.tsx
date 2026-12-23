import { useEffect, useState, type CSSProperties } from 'react'
import { useSize, type Size } from '../page/size.ts'
import { useStageStep } from '../page/stage.ts'
import type { Wrapped } from '../wrapped/format.ts'
import type { Land } from './land.ts'
import { placeLabels, planTrip, type Stop, type Trip } from './trip.ts'
import './trip-map.css'

/** The outlines are written in hundredths of a degree. */
const PATH_UNIT = 100
const SQUARE = 16
/** How far the way between two stops is from a straight line, as a share of its length. */
const BEND = 0.16
const PHASES = ['route', 'places']

interface TripMapProps {
  competitions: Wrapped['competitions']
  /** The countries to colour when the new places get their names. */
  newCountries: string[]
}

/** The way from each competition to the next, and then the places that were new. */
export function TripMap({ competitions, newCountries }: TripMapProps) {
  const [ref, size] = useSize<HTMLDivElement>()
  const phase = PHASES[useStageStep()] ?? 'empty'
  const land = useLand()
  const trip = size.width > 0 && size.height > 0 ? planTrip(competitions, size) : null
  return (
    <div ref={ref} className={`trip trip--${phase}`} aria-hidden="true">
      {trip && (
        <svg width={size.width} height={size.height}>
          <Countries land={land} trip={trip} size={size} newCountries={newCountries} />
          <path
            className="trip-route"
            pathLength={1}
            d={route(trip.stops)}
          />
          {newLast(trip.stops).map(({ x, y, isNew, along }, index) => (
            <rect
              key={index}
              className={isNew ? 'trip-new' : undefined}
              x={x - SQUARE / 2}
              y={y - SQUARE / 2}
              width={SQUARE}
              height={SQUARE}
              rx={SQUARE * 0.18}
              style={{ '--along': along } as CSSProperties}
            />
          ))}
          {placeLabels(trip.stops, size.width).map(({ text, x, y, along, isNew }, index) => (
            <text
              key={index}
              className={isNew ? 'trip-new' : undefined}
              x={x}
              y={y}
              style={{ '--along': along } as CSSProperties}
            >
              {text}
            </text>
          ))}
        </svg>
      )}
    </div>
  )
}

/** Bent a little, so that the way there and the way back are two lines. */
function route(stops: Stop[]): string {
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

/** What comes later covers what is under it, and a later visit must not cover a new place. */
function newLast(stops: Stop[]): Stop[] {
  return [...stops].sort((a, b) => Number(a.isNew) - Number(b.isNew))
}

/** The outlines are most of the app's weight, so they come after the page, and it can do without. */
function useLand(): Land[] {
  const [land, setLand] = useState<Land[]>([])
  useEffect(() => {
    let current = true
    import('virtual:land').then(
      (module) => {
        if (current) setLand(module.default)
      },
      (error: unknown) => console.error(error),
    )
    return () => {
      current = false
    }
  }, [])
  return land
}

interface CountriesProps {
  land: Land[]
  trip: Trip
  size: Size
  newCountries: string[]
}

function Countries({ land, trip: { scale, origin }, size, newCountries }: CountriesProps) {
  // The map can run past the date line, where the world starts again.
  return [-360, 0, 360].flatMap((shift) => {
    const x = origin.x + shift * scale.x
    return land
      .filter(({ box: [west, south, east, north] }) => {
        const inWidth = x + west * scale.x < size.width && x + east * scale.x > 0
        return inWidth && origin.y - north * scale.y < size.height && origin.y - south * scale.y > 0
      })
      .map(({ iso2, path }, index) => (
        <path
          key={`${shift} ${index}`}
          className={
            iso2 !== null && newCountries.includes(iso2) ? 'trip-land trip-land--new' : 'trip-land'
          }
          transform={`matrix(${scale.x / PATH_UNIT} 0 0 ${scale.y / PATH_UNIT} ${x} ${origin.y})`}
          d={path}
        />
      ))
  })
}
