import type { CSSProperties } from 'react'
import { useSize, type Size } from '../page/size.ts'
import { useStageStep } from '../page/stage.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { SQUARE, placeLabels } from './labels.ts'
import type { Land } from './land.ts'
import { landInView, PATH_UNIT, planTrip, route, type Stop, type Trip } from './trip.ts'
import './trip-map.css'
import { useLand } from './use-land.ts'

/** The way is there for two sentences: one to follow it, one to say how long it was. */
const PHASES = ['route', 'route', 'places']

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
  const labels = trip ? placeLabels(trip.stops, size) : []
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
          {labels.map(
            ({ line, along, isNew }, index) =>
              line && (
                <line
                  key={index}
                  className={isNew ? 'trip-new' : undefined}
                  {...line}
                  style={{ '--along': along } as CSSProperties}
                />
              ),
          )}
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
          {labels.map(({ text, x, y, along, isNew }, index) => (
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

/** What comes later covers what is under it, and a later visit must not cover a new place. */
function newLast(stops: Stop[]): Stop[] {
  return [...stops].sort((a, b) => Number(a.isNew) - Number(b.isNew))
}

interface CountriesProps {
  land: Land[]
  trip: Trip
  size: Size
  newCountries: string[]
}

function Countries({ land, trip, size, newCountries }: CountriesProps) {
  const { scale, origin } = trip
  return landInView(land, trip, size).map(({ iso2, path, x }, index) => (
    <path
      key={index}
      className={
        iso2 !== null && newCountries.includes(iso2) ? 'trip-land trip-land--new' : 'trip-land'
      }
      transform={`matrix(${scale.x / PATH_UNIT} 0 0 ${scale.y / PATH_UNIT} ${x} ${origin.y})`}
      d={path}
    />
  ))
}
