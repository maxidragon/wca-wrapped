import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// What jsdom has no layout, fonts, canvas or media queries for.
class StillObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

vi.stubGlobal('ResizeObserver', StillObserver)
vi.stubGlobal('scrollTo', () => {})
vi.stubGlobal('matchMedia', () => ({ matches: true }))
HTMLCanvasElement.prototype.getContext = () => null
Object.defineProperty(document, 'fonts', { value: { load: async () => [] } })

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
