import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import delegateOnly from '../fixtures/delegate-only.json'
import year from '../fixtures/year.json'
import { App } from './App.tsx'
import type { LoginOutcome } from './session/login.ts'
import { endSession, startSession } from './session/session.ts'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  startSession({ name: 'Ola Venn', wcaId: null })
})

function open(path: string, login: Promise<LoginOutcome> | null = null): void {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App login={login} />
    </MemoryRouter>,
  )
}

function answer(body: unknown, status = 200): void {
  fetchMock.mockResolvedValueOnce(Response.json(body, { status }))
}

/** Answers by the address, because the reader's own photo is asked for before their year. */
function answerWithYear(): void {
  fetchMock.mockImplementation(async (address) =>
    address === '/api/wrapped/2017XMPL01/2026' ? Response.json(year) : new Response(null, { status: 404 }),
  )
}

it('opens the year of the person who is signed in at once', async () => {
  startSession({ name: 'Ida Norvell', wcaId: '2017XMPL01' })
  answerWithYear()
  open('/')
  expect(await screen.findByText('Results up to 22 December 2026.')).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'Ida Norvell 2026' })).toBeTruthy()
  expect(screen.getAllByRole('listitem').slice(0, 3).map(({ textContent }) => textContent)).toEqual([
    '11 comps',
    '420 solves',
    '18 podiums',
  ])
  expect(document.title).toBe('Ida Norvell 2026 · WCA Wrapped')
  // Without a layout every part is at the top, so the timer is at the last one.
  expect(document.querySelector('[data-beat]')?.getAttribute('data-beat')).toBe('1:29:04')
  const timer = within(screen.getByRole('group', { name: 'Move through the page' }))
  expect(timer.getByText('2026')).toBeTruthy()
})

it('offers no year to somebody without a WCA ID', () => {
  open('/')
  expect(screen.getByRole('heading', { name: 'Hi Ola' })).toBeTruthy()
  expect(screen.getByText(/You don’t have a WCA ID yet/)).toBeTruthy()
  expect(screen.queryByRole('link')).toBeNull()
})

it('opens a year from an address with the WCA ID in any case', async () => {
  answer(year)
  open('/2017xmpl01/2026')
  expect(await screen.findByRole('heading', { name: 'Ida Norvell 2026' })).toBeTruthy()
  expect(fetchMock.mock.calls[0][0]).toBe('/api/wrapped/2017XMPL01/2026')
})

it('counts delegated competitions for a Delegate who did not compete', async () => {
  answer(delegateOnly)
  open('/2012XMPD01/2026')

  await screen.findByRole('heading', { name: 'Nils Harrow 2026' })
  const [stats] = screen.getAllByRole('list')
  expect(stats.textContent).toBe('13 comps delegated')
})

it('names the last competition of somebody without a year', async () => {
  const last_competition = { name: 'Frostbite Open 2025', city: 'Brno', start: '2025-01-18' }
  answer({ error: '', person: { id: '2017XMPL01', name: 'Ida Norvell', last_competition } }, 404)
  open('/2017XMPL01/2026')

  expect(
    await screen.findByText(/last competition was Frostbite Open 2025, in January 2025\./),
  ).toBeTruthy()
})

it('opens another year of the same person', async () => {
  const past = { ...year, wrapped: { ...year.wrapped, year: 2024 } }
  fetchMock.mockImplementation(async (address) => {
    if (address === '/api/wrapped/2017XMPL01/2026') return Response.json(year)
    if (address === '/api/wrapped/2017XMPL01/2024') return Response.json(past)
    return new Response(null, { status: 404 })
  })
  open('/2017XMPL01/2026')
  await screen.findByRole('heading', { name: 'Ida Norvell 2026' })
  const others = within(screen.getByRole('navigation', { name: 'Other years' }))
  expect(others.getAllByRole('link').map(({ textContent }) => textContent)).toEqual(['2025', '2024'])
  fireEvent.click(others.getByRole('link', { name: '2024' }))

  const heading = await screen.findByRole('heading', { name: 'Ida Norvell 2024' })
  expect(document.activeElement).toBe(heading)
})

it('leads to the other years from one without results', async () => {
  const person = { id: '2017XMPL01', name: 'Ida Norvell', last_competition: null }
  answer({ error: '', person }, 404)
  open('/2017XMPL01/2026')
  expect(await screen.findByRole('link', { name: '2025' })).toBeTruthy()
})

it('says when nobody has the WCA ID', async () => {
  answer({ error: '', person: null }, 404)
  open('/2017XMPL99/2026')

  expect(await screen.findByText('Nobody has the WCA ID 2017XMPL99.')).toBeTruthy()
})

it('loads again after a failure', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  answer({ error: '' }, 503)
  answer(year)
  open('/2017XMPL01/2026')

  expect(await screen.findByText(/The year did not load/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByRole('heading', { name: 'Ida Norvell 2026' })).toBeTruthy()
})

it('treats an answer in another format as a failure, not as a year', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  answer({ exported_at: null, wrapped: { person: { name: 'Ida' } } })
  open('/2017XMPL01/2026')

  expect(await screen.findByText(/The year did not load/)).toBeTruthy()
})

it('asks to wait when the server has had too many requests', async () => {
  answer({ error: '' }, 429)
  open('/2017XMPL01/2026')

  expect(await screen.findByText(/Wait a moment/)).toBeTruthy()
})

it('goes to the latest year from an address without one or with one not on offer', async () => {
  answer(year)
  open('/2017XMPL01/1999')

  expect(await screen.findByRole('heading', { name: 'Ida Norvell 2026' })).toBeTruthy()
  expect(fetchMock.mock.calls[0][0]).toBe('/api/wrapped/2017XMPL01/2026')
})

it('moves the focus to the heading of the year that has loaded', async () => {
  answer(year)
  open('/2017XMPL01/2026')
  const heading = await screen.findByRole('heading', { name: 'Ida Norvell 2026' })
  expect(document.activeElement).toBe(heading)
})

it('says nothing about a last competition when there is none', async () => {
  const person = { id: '2020XMPL09', name: 'Ola Venn', last_competition: null }
  answer({ error: 'Nothing', person }, 404)
  open('/2020XMPL09/2026')
  expect(await screen.findByText('No results in 2026.')).toBeTruthy()
})

it('leaves out the date of the export once the year is over', async () => {
  answer({ ...year, exported_at: '2027-01-10 00:00:15' })
  open('/2017XMPL01/2026')
  await screen.findByRole('heading', { name: 'Ida Norvell 2026' })
  expect(screen.queryByText(/^Results up to/)).toBeNull()
})

it('opens a year from its address without signing in', async () => {
  endSession()
  answer(year)
  open('/2017XMPL01/2026')
  await screen.findByRole('heading', { name: 'Ida Norvell 2026' })
  expect(fetchMock.mock.calls[0][0]).toBe('/api/wrapped/2017XMPL01/2026')

  fireEvent.click(screen.getByRole('link', { name: 'Not you?' }))
  expect(screen.getByRole('button', { name: 'Sign in with WCA' })).toBeTruthy()
  expect(document.activeElement?.tagName).toBe('H1')
})

it('opens the latest year of the WCA ID that was typed, in any case', async () => {
  endSession()
  answerWithYear()
  open('/')
  fireEvent.change(screen.getByLabelText('or enter your WCA ID'), {
    target: { value: ' 2017xmpl01 ' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Go' }))
  expect(await screen.findByRole('heading', { name: 'Ida Norvell 2026' })).toBeTruthy()
})

it.each(['', 'Ida Norvell', '2017XMPL1'])('asks for a WCA ID instead of "%s"', (typed) => {
  endSession()
  open('/')
  fireEvent.change(screen.getByLabelText('or enter your WCA ID'), { target: { value: typed } })
  fireEvent.click(screen.getByRole('button', { name: 'Go' }))
  expect(screen.getByRole('status').textContent).toMatch(/not a WCA ID/)
  expect(fetchMock).not.toHaveBeenCalled()
})

it('forgets how signing in ended once a year has been opened', async () => {
  endSession()
  answerWithYear()
  open('/', Promise.resolve<LoginOutcome>('failed'))
  await screen.findByText(/Signing in did not work/)
  fireEvent.change(screen.getByLabelText('or enter your WCA ID'), {
    target: { value: '2017XMPL01' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Go' }))
  await screen.findByRole('heading', { name: 'Ida Norvell 2026' })
  fireEvent.click(screen.getByRole('link', { name: 'Not you?' }))
  expect(screen.getByRole('status').textContent).toBe('')
})

it('opens the page that was asked for once signing in is done', async () => {
  endSession()
  answerWithYear()
  open('/2017XMPL01/2026', new Promise<LoginOutcome>(() => {}))
  expect(screen.getByRole('status').textContent).toBe('Signing in.')

  act(() => startSession({ name: 'Ida Norvell', wcaId: '2017XMPL01' }))
  expect(await screen.findByText('Results up to 22 December 2026.')).toBeTruthy()
})

it('goes from signing in to the reader’s own year without a click', async () => {
  endSession()
  answerWithYear()
  open('/', new Promise<LoginOutcome>(() => {}))
  expect(screen.getByRole('status').textContent).toBe('Signing in.')
  expect(screen.queryByRole('button', { name: 'Sign in with WCA' })).toBeNull()

  act(() => startSession({ name: 'Ida Norvell', wcaId: '2017XMPL01' }))
  // The name is there before the year is.
  expect(screen.getByRole('heading', { name: 'Ida Norvell 2026' })).toBeTruthy()
  expect(screen.getByRole('status').textContent).toBe('Loading.')
  expect(await screen.findByText('Results up to 22 December 2026.')).toBeTruthy()
})

it('does not put the reader’s name on the year of somebody else while it loads', () => {
  startSession({ name: 'Ola Venn', wcaId: '2020XMPL09' })
  fetchMock.mockReturnValue(new Promise(() => {}))
  open('/2017XMPL01/2026')
  expect(screen.getByRole('status').textContent).toBe('Loading.')
  expect(screen.queryByText(/Ola/)).toBeNull()
})

it.each([
  ['refused', /because you did not allow it/],
  ['busy', /Wait a moment, then try again/],
  ['failed', /Signing in did not work/],
] as const)('says so when signing in was %s', async (outcome, words) => {
  endSession()
  open('/', Promise.resolve(outcome))
  expect(await screen.findByText(words)).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Sign in with WCA' })).toBeTruthy()
  await waitFor(() => expect(document.activeElement?.tagName).toBe('H1'))
  // The timer's label, which must not say that it still goes on.
  expect(screen.queryByText('signing in')).toBeNull()
})

it('forgets how an earlier login ended once somebody is signed in', async () => {
  const login = Promise.resolve<LoginOutcome>('failed')
  open('/', login)
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  await act(() => login)
  expect(screen.getByRole('status').textContent).toBe('')
})

it('signs the reader out', () => {
  open('/')
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  expect(screen.getByRole('button', { name: 'Sign in with WCA' })).toBeTruthy()
  expect(document.activeElement?.tagName).toBe('H1')
})

it('signs out from a year, and leaves its address for whoever signs in next', async () => {
  startSession({ name: 'Ida Norvell', wcaId: '2017XMPL01' })
  answerWithYear()
  open('/2017XMPL01/2026')
  await screen.findByText('Results up to 22 December 2026.')
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  expect(screen.getByRole('button', { name: 'Sign in with WCA' })).toBeTruthy()
})

it('leads from the year of somebody else to the reader’s own', async () => {
  startSession({ name: 'Ida Norvell', wcaId: '2017XMPL01' })
  answerWithYear()
  open('/2012XMPD01/2026')
  fireEvent.click(screen.getByRole('link', { name: 'My year' }))
  expect(await screen.findByText('Results up to 22 December 2026.')).toBeTruthy()
})

it('leaves for the WCA from the button', () => {
  endSession()
  const assign = vi.fn()
  const { location } = window
  vi.stubGlobal('location', { ...location, assign })
  open('/')
  fireEvent.click(screen.getByRole('button', { name: 'Sign in with WCA' }))
  vi.stubGlobal('location', location)
  const { pathname, searchParams } = new URL(String(assign.mock.calls[0][0]), 'http://localhost')
  expect(pathname).toBe('/oauth/authorize')
  expect(searchParams.get('response_type')).toBe('code')
  expect(searchParams.get('scope')).toBe('public')
  expect(searchParams.get('state')).toMatch(/^[0-9a-f]{32}$/)
})

it('says so when the browser blocks storage', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  endSession()
  open('/')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('blocked', 'SecurityError')
  })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in with WCA' }))
  expect(screen.getByText(/does not let this page store anything/)).toBeTruthy()
})

it.each([
  ['damaged', '{"name":'],
  ['from an older version', '{"token":"a-token"}'],
])('asks to sign in when the stored session is %s', (_, stored) => {
  localStorage.setItem('wca-wrapped.session', stored)
  open('/')
  expect(screen.getByRole('button', { name: 'Sign in with WCA' })).toBeTruthy()
})

it.each(['storage', 'pageshow'])('notices on %s that another tab signed out', (type) => {
  open('/')
  localStorage.clear()
  act(() => void window.dispatchEvent(new Event(type)))
  expect(screen.getByRole('button', { name: 'Sign in with WCA' })).toBeTruthy()
})
