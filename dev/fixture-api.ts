import { readdirSync, readFileSync } from 'node:fs'
import type { ServerResponse } from 'node:http'
import type { Connect, Plugin } from 'vite'
import type { Wrapped } from '../src/wrapped/format.ts'

const FIXTURES = new URL('../fixtures/', import.meta.url)
const TOKEN = 'fixture-session'
const ROUTE = /^\/api\/wrapped\/([^/]+)\/(\d+)$/
const CODE = 'fixture-code'
const LOGIN = JSON.stringify({
  token: TOKEN,
  userInfo: { username: 'Ida Norvell', wcaId: '2017XMPL01' },
})

/**
 * Stands in for the wca_db endpoint, and for signing in at the WCA, in `npm run dev` and
 * `npm run preview`, so the app runs without a wca_db server. The photos and the WCIFs
 * still come from the WCA. Everybody in `fixtures/` is invented. Nothing of this is part of a build.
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
  if (pathname === '/api/wrapped/login') return void logIn(req, res)
  const [, personId, year] = ROUTE.exec(pathname) ?? []
  if (!personId) return next()
  if (req.headers.authorization !== `Bearer ${TOKEN}`) {
    return send(res, 401, JSON.stringify({ error: 'Log in with your WCA account.' }))
  }
  const answers = readdirSync(FIXTURES)
    .map((file) => JSON.parse(readFileSync(new URL(file, FIXTURES), 'utf8')))
    .filter(({ wrapped }) => wrapped.person.id === personId)
  const found = answers.find(({ wrapped }) => wrapped.year === Number(year))
  if (found) return send(res, 200, JSON.stringify(found))
  const person = answers.length > 0 ? lastSeen(answers[0].wrapped) : null
  send(res, 404, JSON.stringify({ error: 'No competitions that year.', person }))
}

function lastSeen({ person: { id, name }, competitions }: Wrapped) {
  return { id, name, last_competition: competitions.at(-1) ?? null }
}

/** As strict as the server, so that a login it would refuse does not pass here. */
async function logIn(req: Connect.IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') return send(res, 404, '{}')
  let text = ''
  for await (const chunk of req) text += String(chunk)
  const { code, redirectUri } = JSON.parse(text || '{}')
  if (code !== CODE || typeof redirectUri !== 'string') {
    return send(res, 400, JSON.stringify({ message: 'The WCA did not accept the code.' }))
  }
  send(res, 200, LOGIN)
}

/** Comes straight back, as the WCA does for somebody who has already allowed the application. */
function signIn(query: URLSearchParams, res: ServerResponse): void {
  const back = new URLSearchParams({ code: CODE, state: query.get('state') ?? '' })
  res.statusCode = 302
  res.setHeader('Location', `${query.get('redirect_uri')}?${back}`)
  res.end()
}

function send(res: ServerResponse, status: number, body: string): void {
  res.setHeader('Content-Type', 'application/json')
  res.statusCode = status
  res.end(body)
}
