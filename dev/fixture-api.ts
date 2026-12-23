import { readdirSync, readFileSync } from 'node:fs'
import type { Connect, Plugin } from 'vite'

const FIXTURES = new URL('../fixtures/', import.meta.url)
const ROUTE = /^\/api\/wrapped\/([^/]+)\/(\d+)$/

/**
 * Stands in for the wca_db endpoint in `npm run dev` and `npm run preview`, so the app runs
 * without a server or a network. Everybody in `fixtures/` is invented. Nothing of this is part
 * of a build.
 */
export function fixtureApi(): Plugin {
  return {
    name: 'fixture-api',
    configureServer: ({ middlewares }) => void middlewares.use(answer),
    configurePreviewServer: ({ middlewares }) => void middlewares.use(answer),
  }
}

const answer: Connect.NextHandleFunction = (req, res, next) => {
  const [, personId, year] = ROUTE.exec(req.url ?? '') ?? []
  if (!personId) return next()
  const body = readdirSync(FIXTURES)
    .map((file) => readFileSync(new URL(file, FIXTURES), 'utf8'))
    .find((text) => {
      const { wrapped } = JSON.parse(text)
      return wrapped.person.id === personId && wrapped.year === Number(year)
    })
  res.setHeader('Content-Type', 'application/json')
  res.statusCode = body ? 200 : 404
  res.end(body ?? JSON.stringify({ error: 'No competitions that year.', person: null }))
}
