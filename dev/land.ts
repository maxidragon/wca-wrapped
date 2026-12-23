import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import isoCodes from 'i18n-iso-countries'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import type { Plugin } from 'vite'
import type { Land } from '../src/map/land.ts'

const ID = 'virtual:land'
const ATLAS = createRequire(import.meta.url).resolve('world-atlas/countries-50m.json')
/** Of a degree: finer than the atlas itself, and short to write. */
const PRECISION = 100
const FEWEST_POINTS = 3
/** In the atlas without a code of ISO 3166, which the WCA has one for. */
const KOSOVO = 'Kosovo'
/** Goes round the pole, so it has no outline on a flat map. Nobody competes there. */
const ANTARCTICA = 'AQ'

type Ring = number[][]
type Atlas = Topology<{ countries: GeometryCollection<{ name: string }> }>

/** Makes `virtual:land`, the outlines of all countries, from Natural Earth's public domain data. */
export function land(): Plugin {
  return {
    name: 'land',
    resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
    load(id) {
      if (id !== `\0${ID}`) return
      // Parsing a string is quicker for a browser than reading a literal this large.
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(countries()))})`
    },
  }
}

export function countries(): Land[] {
  const atlas: Atlas = JSON.parse(readFileSync(ATLAS, 'utf8'))
  return feature(atlas, atlas.objects.countries).features.flatMap(({ id, properties, geometry }) => {
    const iso2 = properties.name === KOSOVO ? 'XK' : (id && isoCodes.numericToAlpha2(id)) || null
    if (iso2 === ANTARCTICA) return []
    if (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') {
      throw new Error(`${properties.name} has no outline.`)
    }
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
    const rings = polygons.flat().map(unbroken)
    return [{ iso2, box: boxOf(rings.flat()), path: rings.map(pathOf).join('') }]
  })
}

/** An outline across the date line goes on past 180 degrees instead of jumping to the other side. */
function unbroken(ring: Ring): Ring {
  let turn = 0
  return ring.map(([lon, lat], index) => {
    const step = index === 0 ? 0 : lon - ring[index - 1][0]
    if (step > 180) turn -= 360
    if (step < -180) turn += 360
    return [lon + turn, lat]
  })
}

function boxOf(points: Ring): Land['box'] {
  const box: Land['box'] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [lon, lat] of points) {
    box[0] = Math.min(box[0], lon)
    box[1] = Math.min(box[1], lat)
    box[2] = Math.max(box[2], lon)
    box[3] = Math.max(box[3], lat)
  }
  return box
}

/** Relative steps in hundredths of a degree, north up; empty for a speck of an island. */
function pathOf(ring: Ring): string {
  const points = ring.map(([lon, lat]) => [
    Math.round(lon * PRECISION),
    Math.round(-lat * PRECISION),
  ])
  const steps = points.slice(1).flatMap(([x, y], index) => {
    const [fromX, fromY] = points[index]
    return x === fromX && y === fromY ? [] : [`${x - fromX} ${y - fromY}`]
  })
  return steps.length < FEWEST_POINTS ? '' : `M${points[0].join(' ')}l${steps.join(' ')}z`
}
