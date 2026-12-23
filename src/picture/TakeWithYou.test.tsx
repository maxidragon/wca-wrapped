import { render } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import fullYear from '../../fixtures/year.json'
import { WrappedResponse } from '../wrapped/format.ts'
import { drawPicture } from './draw.ts'
import { TakeWithYou } from './TakeWithYou.tsx'

vi.mock(import('./draw.ts'), async (original) => ({ ...(await original()), drawPicture: vi.fn() }))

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
