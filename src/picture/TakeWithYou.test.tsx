import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import fullYear from '../../fixtures/year.json'
import { WrappedResponse } from '../wrapped/format.ts'
import { drawPicture } from './draw.ts'
import { sharePicture } from './share.ts'
import { TakeWithYou } from './TakeWithYou.tsx'

vi.mock(import('./draw.ts'), async (original) => ({ ...(await original()), drawPicture: vi.fn() }))
vi.mock(import('./share.ts'), () => ({ sharePicture: vi.fn(), sharesPictures: () => false }))

it('has a picture to save while the font is still loading, and draws it again after', async () => {
  let loaded: (faces: FontFace[]) => void = () => {}
  const font = new Promise<FontFace[]>((resolve) => {
    loaded = resolve
  })
  const canvas = document.createElement('canvas')
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    // Only handed on to the mocked drawPicture.
    canvas as unknown as CanvasRenderingContext2D,
  )
  vi.spyOn(document.fonts, 'load').mockReturnValue(font)
  render(<TakeWithYou wrapped={WrappedResponse.parse(fullYear).wrapped} />)
  expect(drawPicture).toHaveBeenCalledTimes(1)
  loaded([])
  await vi.waitFor(() => expect(drawPicture).toHaveBeenCalledTimes(2))
})

it('draws the picture in the colour that was chosen, and saves it under the ID and the year', () => {
  vi.mocked(drawPicture).mockClear()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    // Only handed on to the mocked drawPicture.
    {} as CanvasRenderingContext2D,
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) =>
    done(new Blob(['x'], { type: 'image/png' })),
  )
  render(<TakeWithYou wrapped={WrappedResponse.parse(fullYear).wrapped} />)
  fireEvent.click(screen.getByRole('button', { name: 'Blue' }))
  expect(screen.getByRole('button', { name: 'Blue' }).getAttribute('aria-pressed')).toBe('true')
  expect(vi.mocked(drawPicture).mock.lastCall?.[2]).toBe('blue')

  fireEvent.click(screen.getByRole('button', { name: 'Save picture' }))
  const file = vi.mocked(sharePicture).mock.calls[0][0]
  expect([file.name, file.type]).toEqual(['2017XMPL01-2026.png', 'image/png'])
})
