import * as z from 'zod'
import { WCA_DB_URL } from '../wrapped/api.ts'
import { startSession } from './session.ts'

const CLIENT_ID = import.meta.env.VITE_WCA_CLIENT_ID ?? ''

/** Without a client ID the development server signs people in itself: see `dev/fixture-api.ts`. */
const AUTHORIZE_URL = CLIENT_ID
  ? 'https://www.worldcubeassociation.org/oauth/authorize'
  : '/oauth/authorize'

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

export type LoginOutcome = 'signed-in' | 'refused' | 'failed'

/** Has to be one of the redirect addresses in the settings of the WCA application. */
function redirectUri(): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}`
}

/** The page at the WCA that asks the reader for consent. Remembers where to come back to. */
export function departToWca(): string {
  const state = crypto.randomUUID()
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

/**
 * Finishes signing in when the WCA has just sent the reader back, and is null at any other time.
 * Puts the page they were on back into the address, so it has to run before the router reads it.
 * A code works once, so it must not run twice for one return.
 */
export function returnFromWca(): Promise<LoginOutcome> | null {
  const query = new URLSearchParams(window.location.search)
  const code = query.get('code')
  const error = query.get('error')
  if (code === null && error === null) return null

  const stored = sessionStorage.getItem(DEPARTURE)
  sessionStorage.removeItem(DEPARTURE)
  const departure = stored === null ? null : Departure.parse(JSON.parse(stored))
  const hash = departure?.hash ?? window.location.hash
  window.history.replaceState(null, '', `${window.location.pathname}${hash}`)

  if (departure === null || query.get('state') !== departure.state) return Promise.resolve('failed')
  if (code === null) return Promise.resolve(error === 'access_denied' ? 'refused' : 'failed')
  return logIn(code).then(
    () => 'signed-in',
    (reason: unknown) => {
      console.error(reason)
      return 'failed'
    },
  )
}

async function logIn(code: string): Promise<void> {
  const response = await fetch(`${WCA_DB_URL}/api/wrapped/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, redirectUri: redirectUri() }),
  })
  if (!response.ok) throw new Error(`The wca_db server answered ${response.status} to a login.`)
  const { token, userInfo } = LoginResponse.parse(await response.json())
  startSession({ token, name: userInfo.username, wcaId: userInfo.wcaId })
}
