import { beforeEach, expect, it, vi } from 'vitest'
import { departToWca, returnFromWca } from './login.ts'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  localStorage.clear()
  sessionStorage.clear()
  window.history.replaceState(null, '', '/#/2017XMPL01/2026')
})

/** Leaves for the WCA, and comes back to the address it was given with this answer. */
function comeBackWith(answer: Record<string, string>): void {
  const { searchParams } = new URL(departToWca(), window.location.origin)
  const query = new URLSearchParams({ state: searchParams.get('state') ?? '', ...answer })
  window.history.replaceState(null, '', `${searchParams.get('redirect_uri')}?${query}`)
}

it('does nothing when the reader does not come from the WCA', () => {
  expect(returnFromWca()).toBeNull()
  expect(window.location.hash).toBe('#/2017XMPL01/2026')
})

it('trades the code for a session, and goes back to the page the reader was on', async () => {
  fetchMock.mockResolvedValueOnce(
    Response.json({ token: 'a-token', userInfo: { username: 'Ida Norvell', wcaId: null } }),
  )
  comeBackWith({ code: 'a-code' })
  const login = returnFromWca()
  expect(window.location.search).toBe('')
  expect(window.location.hash).toBe('#/2017XMPL01/2026')

  expect(await login).toBe('signed-in')
  const [address, init] = fetchMock.mock.calls[0]
  expect(address).toBe('/api/wrapped/login')
  expect(JSON.parse(String(init?.body))).toEqual({
    code: 'a-code',
    redirectUri: `${window.location.origin}${import.meta.env.BASE_URL}`,
  })
  expect(JSON.parse(localStorage.getItem('wca-wrapped.session') ?? '')).toEqual({
    token: 'a-token',
    name: 'Ida Norvell',
    wcaId: null,
  })
})

it.each(['/', '/#/'])('goes on to the reader’s own year from the start at %s', (start) => {
  window.history.replaceState(null, '', start)
  fetchMock.mockResolvedValueOnce(Response.json({ message: '' }, { status: 500 }))
  vi.spyOn(console, 'error').mockImplementation(() => {})
  comeBackWith({ code: 'a-code' })
  void returnFromWca()
  expect(window.location.hash).toBe('#/me')
})

it('does not send a code that comes with the state of another login', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  comeBackWith({ code: 'a-code', state: 'of-somebody-else' })
  expect(await returnFromWca()).toBe('failed')
  expect(fetchMock).not.toHaveBeenCalled()
})

it('does not send a code to somebody who never left for the WCA', async () => {
  window.history.replaceState(null, '', '/?code=a-code&state=a-state')
  expect(await returnFromWca()).toBe('failed')
  expect(fetchMock).not.toHaveBeenCalled()
})

it('tells a refusal from a failure', async () => {
  comeBackWith({ error: 'access_denied' })
  expect(await returnFromWca()).toBe('refused')
  comeBackWith({ error: 'server_error' })
  expect(await returnFromWca()).toBe('failed')
})

it('fails when the server does not take the code', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  fetchMock.mockResolvedValueOnce(Response.json({ message: '' }, { status: 500 }))
  comeBackWith({ code: 'a-code' })
  expect(await returnFromWca()).toBe('failed')
  expect(localStorage.length).toBe(0)
})

it('tells too many logins from a failure', async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ message: '' }, { status: 429 }))
  comeBackWith({ code: 'a-code' })
  expect(await returnFromWca()).toBe('busy')
})

it('fails without a page when what it remembered is damaged', async () => {
  comeBackWith({ code: 'a-code' })
  sessionStorage.setItem('wca-wrapped.departure', '{"state":')
  expect(await returnFromWca()).toBe('failed')
  expect(fetchMock).not.toHaveBeenCalled()
})
