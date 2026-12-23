import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import delegateOnly from '../fixtures/delegate-only.json'
import year from '../fixtures/year.json'
import { App } from './App.tsx'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

function open(path: string): void {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

function answer(body: unknown, status = 200): void {
  fetchMock.mockResolvedValueOnce(Response.json(body, { status }))
}

function search(text: string): void {
  fireEvent.change(screen.getByLabelText('Name or WCA ID'), { target: { value: text } })
  fireEvent.click(screen.getByRole('button', { name: 'Open 2026' }))
}

it('opens the year of a WCA ID typed in any case', async () => {
  answer(year)
  open('/')
  search(' 2017xmpl01 ')

  expect(await screen.findByRole('heading', { name: 'Ida Norvell 2026' })).toBeTruthy()
  expect(fetchMock.mock.calls[0][0]).toBe('/api/wrapped/2017XMPL01/2026')
  expect(screen.getByText(/^11 competitions, 84 rounds, 420 solves\. 38 finals/)).toBeTruthy()
  expect(screen.getByText('As of 22 December 2026.')).toBeTruthy()
  expect(document.title).toBe('Ida Norvell 2026 · WCA Wrapped')
  const timer = within(screen.getByRole('group', { name: 'Move through the page' }))
  expect(timer.getByText('1:29:04')).toBeTruthy()
})

it('finds a person by name, and leaves out accounts without a WCA ID', async () => {
  const avatar = { thumb_url: 'https://example.org/a.png', is_default: true }
  answer({
    result: [
      { wca_id: '2017XMPL01', name: 'Ida Norvell', country_iso2: 'PL', avatar },
      { wca_id: null, name: 'Ida Newcomer', country_iso2: 'PL', avatar },
    ],
  })
  answer(year)
  open('/')
  search('ida')

  const found = await screen.findByRole('link', { name: /Ida Norvell/ })
  expect(screen.queryByText('Ida Newcomer')).toBeNull()
  expect(String(fetchMock.mock.calls[0][0])).toContain('q=ida&persons_table=true')
  fireEvent.click(found)
  expect(await screen.findByRole('heading', { name: 'Ida Norvell 2026' })).toBeTruthy()
})

it('says when the search finds nobody and when it does not answer', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  answer({ result: [] })
  open('/')
  search('zzz')
  expect(await screen.findByText(/Nobody called “zzz”/)).toBeTruthy()

  fetchMock.mockRejectedValueOnce(new TypeError('offline'))
  search('ida')
  expect(await screen.findByText(/The WCA search did not answer/)).toBeTruthy()
})

it('counts delegated competitions for a Delegate who did not compete', async () => {
  answer(delegateOnly)
  open('/2012XMPD01/2026')

  expect(await screen.findByText('Delegated 13 competitions.')).toBeTruthy()
  expect(screen.queryByText('Competitions each month')).toBeNull()
})

it('names the last competition of somebody without a year', async () => {
  const last_competition = { name: 'Frostbite Open 2025', city: 'Brno', start: '2025-01-18' }
  answer({ error: '', person: { id: '2017XMPL01', name: 'Ida Norvell', last_competition } }, 404)
  open('/2017XMPL01/2026')

  expect(
    await screen.findByText(/last competition was Frostbite Open 2025, in January 2025\./),
  ).toBeTruthy()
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
