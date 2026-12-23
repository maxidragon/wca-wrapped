import { expect, it, vi } from 'vitest'
import { sharePicture } from './share.ts'

const picture = new File(['x'], '2017XMPL01-2026.png', { type: 'image/png' })

/** A device with a share menu that ends the way `share` does; returns the names of saved files. */
function device(share: () => Promise<void>, { touch = true } = {}): string[] {
  const saved: string[] = []
  vi.stubGlobal('matchMedia', () => ({ matches: touch }))
  Object.assign(navigator, { share, canShare: () => true })
  Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} })
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push(this.download)
  })
  return saved
}

it('hands the picture to the share menu of a phone', async () => {
  const share = vi.fn(async () => {})
  const saved = device(share)
  await sharePicture(picture)
  expect(share).toHaveBeenCalledWith({ files: [picture] })
  expect(saved).toEqual([])
})

it('saves the picture on a computer, even one with a share menu', async () => {
  const share = vi.fn(async () => {})
  const saved = device(share, { touch: false })
  await sharePicture(picture)
  expect(share).not.toHaveBeenCalled()
  expect(saved).toEqual(['2017XMPL01-2026.png'])
})

it('does nothing more when the share menu is closed', async () => {
  const saved = device(() => Promise.reject(new DOMException('closed', 'AbortError')))
  await sharePicture(picture)
  expect(saved).toEqual([])
})

it('saves the picture when sharing fails', async () => {
  const saved = device(() => Promise.reject(new DOMException('no', 'NotAllowedError')))
  await sharePicture(picture)
  expect(saved).toEqual(['2017XMPL01-2026.png'])
})

it('does nothing more on a second tap while the share menu opens', async () => {
  const saved = device(() => Promise.reject(new DOMException('busy', 'InvalidStateError')))
  await sharePicture(picture)
  expect(saved).toEqual([])
})
