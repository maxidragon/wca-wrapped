import { expect, it, vi } from 'vitest'
import { fetchWcif } from './wcif.ts'

const { signal } = new AbortController()

it('refuses another major version of the format', async () => {
  const wcif = { formatVersion: '3.0', persons: [], events: [], schedule: { venues: [] } }
  vi.stubGlobal('fetch', async () => Response.json(wcif))
  await expect(fetchWcif('ExampleOpen2026', signal)).rejects.toThrow('formatVersion')
})

it('fails when the WCA has no such competition', async () => {
  vi.stubGlobal('fetch', async () => new Response(null, { status: 404 }))
  await expect(fetchWcif('ExampleOpen2026', signal)).rejects.toThrow('404')
})
