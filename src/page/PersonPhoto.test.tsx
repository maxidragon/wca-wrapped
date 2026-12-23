import { cleanup, render, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { fetchPhoto } from '../wca/api.ts'
import { PersonPhoto } from './PersonPhoto.tsx'

vi.mock(import('../wca/api.ts'), async (original) => ({ ...(await original()), fetchPhoto: vi.fn() }))

it('asks again for a photo that did not load, and once for one that did', async () => {
  vi.mocked(fetchPhoto).mockRejectedValueOnce(new TypeError('offline'))
  vi.mocked(fetchPhoto).mockResolvedValue('https://example.org/a.png')
  const show = () => render(<PersonPhoto id="2017XMPL01" name="Ida Norvell" />)

  show()
  await waitFor(() => expect(fetchPhoto).toHaveBeenCalledTimes(1))
  await new Promise((resolve) => setTimeout(resolve))
  cleanup()
  show()
  await waitFor(() => expect(document.querySelector('img')).not.toBeNull())
  cleanup()
  show()
  await waitFor(() => expect(document.querySelector('img')).not.toBeNull())
  expect(fetchPhoto).toHaveBeenCalledTimes(2)
})
