import * as z from 'zod'
import { WCA_DB_URL } from '../wrapped/api.ts'
import { OWN_YEAR } from './own-year.ts'
import { startSession } from './session.ts'
import { parseStored } from './stored.ts'

const CLIENT_ID = import.meta.env.VITE_WCA_CLIENT_ID ?? ''

/** Without a client ID the development server signs people in itself: see `dev/fixture-api.ts`. */
const AUTHORIZE_URL = CLIENT_ID
  ? 'https://www.worldcubeassociation.org/oauth/authorize'
  : '/oauth/authorize'

/** The server asks the WCA before it answers, so a slow answer is not yet a failure. */
const LOGIN_TIMEOUT_MS = 20_000

/** What this page has to remember while the reader is at the WCA. */
const DEPARTURE = 'wca-wrapped.departure'

const Departure = z.object({
  /** Comes back with the answer, so that nobody else's answer is taken for it. */
  state: z.string(),
  /** The page the reader was on, as a hash. */
  hash: z.string(),
})

const LoginResponse = z.object({
  token: z.string(),
  userInfo: z.object({ username: z.string(), wcaId: z.string().nullable() }),
})

/** `busy` when the server refused because of too many requests from this address. */
export type LoginOutcome = 'signed-in' | 'refused' | 'busy' | 'failed'

/** Has to be one of the redirect addresses in the settings of the WCA application. */
function redirectUri(): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}`
}

/**
 * The page at the WCA that asks the reader for consent. Remembers where to come back to, so it
 * throws in a browser that blocks storage.
 */
export function departToWca(): string {
  const state = randomState()
  sessionStorage.setItem(DEPARTURE, JSON.stringify({ state, hash: window.location.hash }))
  const query = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: redirectUri(),
    response_type: 'code',
    scope: 'public',
    state,
  })
  return `${AUTHORIZE_URL}?${query}`
}

/** `crypto.randomUUID` is missing from a page served without HTTPS, such as a preview on a phone. */
function randomState(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * Finishes signing in when the WCA has just sent the reader back, and is null at any other time.
 * Puts the page they were on back into the address, so it has to run before the router reads it.
 * From the start they go straight to their own year.
 * A code works once, so it must not run twice for one return.
 */
export function returnFromWca(): Promise<LoginOutcome> | null {
  const query = new URLSearchParams(window.location.search)
  const code = query.get('code')
  const error = query.get('error')
  if (code === null && error === null) return null

  const departure = takeDeparture()
  const left = departure?.hash ?? window.location.hash
  const hash = left === '' || left === '#/' ? `#${OWN_YEAR}` : left
  window.history.replaceState(null, '', `${window.location.pathname}${hash}`)

  if (departure === null || query.get('state') !== departure.state) return Promise.resolve('failed')
  if (code === null) return Promise.resolve(error === 'access_denied' ? 'refused' : 'failed')
  return logIn(code).catch((reason: unknown) => {
    console.error(reason)
    return 'failed'
  })
}

function takeDeparture(): z.infer<typeof Departure> | null {
  try {
    const stored = sessionStorage.getItem(DEPARTURE)
    sessionStorage.removeItem(DEPARTURE)
    return parseStored(Departure, stored)
  } catch {
    // A browser that blocks storage throws. Nothing can have been kept there.
    return null
  }
}

async function logIn(code: string): Promise<LoginOutcome> {
  const response = await fetch(`${WCA_DB_URL}/api/wrapped/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, redirectUri: redirectUri() }),
    signal: AbortSignal.timeout(LOGIN_TIMEOUT_MS),
  })
  if (response.status === 429) return 'busy'
  if (!response.ok) throw new Error(`The wca_db server answered ${response.status} to a login.`)
  const { token, userInfo } = LoginResponse.parse(await response.json())
  startSession({ token, name: userInfo.username, wcaId: userInfo.wcaId })
  return 'signed-in'
}
