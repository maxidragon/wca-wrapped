import { readdirSync, readFileSync } from 'node:fs'
import type { ServerResponse } from 'node:http'
import type { Connect, Plugin } from 'vite'

const FIXTURES = new URL('../fixtures/', import.meta.url)
const TOKEN = 'fixture-session'
const ROUTE = /^\/api\/wrapped\/([^/]+)\/(\d+)$/
const LOGIN = JSON.stringify({
  token: TOKEN,
  userInfo: { username: 'Ida Norvell', wcaId: '2017XMPL01' },
})

/**
 * Stands in for the wca_db endpoint, and for signing in at the WCA, in `npm run dev` and
 * `npm run preview`, so the app runs without a server or a network. Everybody in `fixtures/` is
 * invented. Nothing of this is part of a build.
 */
export function fixtureApi(): Plugin {
  return {
    name: 'fixture-api',
    configureServer: ({ middlewares }) => void middlewares.use(answer),
    configurePreviewServer: ({ middlewares }) => void middlewares.use(answer),
  }
}

const answer: Connect.NextHandleFunction = (req, res, next) => {
  const { pathname, searchParams } = new URL(req.url ?? '', 'http://localhost')
  if (pathname === '/oauth/authorize') return signIn(searchParams, res)
  if (pathname === '/api/wrapped/login') return send(res, 200, LOGIN)
  const [, personId, year] = ROUTE.exec(pathname) ?? []
  if (!personId) return next()
  if (req.headers.authorization !== `Bearer ${TOKEN}`) {
    return send(res, 401, JSON.stringify({ error: 'Log in with your WCA account.' }))
  }
  const body = readdirSync(FIXTURES)
    .map((file) => readFileSync(new URL(file, FIXTURES), 'utf8'))
    .find((text) => {
      const { wrapped } = JSON.parse(text)
      return wrapped.person.id === personId && wrapped.year === Number(year)
    })
  if (!body) {
    return send(res, 404, JSON.stringify({ error: 'No competitions that year.', person: null }))
  }
  send(res, 200, body)
}

/** Comes straight back, as the WCA does for somebody who has already allowed the application. */
function signIn(query: URLSearchParams, res: ServerResponse): void {
  const back = new URLSearchParams({ code: 'fixture-code', state: query.get('state') ?? '' })
  res.statusCode = 302
  res.setHeader('Location', `${query.get('redirect_uri')}?${back}`)
  res.end()
}

function send(res: ServerResponse, status: number, body: string): void {
  res.setHeader('Content-Type', 'application/json')
  res.statusCode = status
  res.end(body)
}
