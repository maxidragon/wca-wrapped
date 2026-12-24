import { render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useWaitStart } from './wait.ts'

afterEach(() => {
  vi.restoreAllMocks()
})

function Waiting() {
  return <p>{useWaitStart()}</p>
}

it('goes on with the wait of the screen it takes over from, and starts anew after a pause', () => {
  const now = vi.spyOn(performance, 'now').mockReturnValue(1000)
  const { container, rerender } = render(<Waiting key="first" />)
  now.mockReturnValue(2500)
  rerender(<Waiting key="second" />)
  expect(container.textContent).toBe('1000')

  rerender(<p>There</p>)
  rerender(<Waiting key="third" />)
  expect(container.textContent).toBe('2500')
})
