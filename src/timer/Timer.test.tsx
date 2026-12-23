import { act, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Face } from '../page/Face.tsx'
import { Timer } from './Timer.tsx'

function placeAt(element: Element, top: number): void {
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, top, 390, 800))
}

it('shows the part that has come up to the reading line, and moves to its neighbours', () => {
  render(
    <>
      <Face color="white" beat={{ value: '1', label: 'first' }}>
        one
      </Face>
      <Face color="green" beat={{ value: '2', label: 'second' }}>
        two
      </Face>
      <Timer />
    </>,
  )
  const [first, second] = document.querySelectorAll('section')
  const scrollIntoView = vi.fn()
  first.scrollIntoView = scrollIntoView
  const scrollTo = (top: number) => {
    placeAt(first, -top)
    placeAt(second, 800 - top)
    act(() => void window.dispatchEvent(new Event('scroll')))
  }

  scrollTo(0)
  expect(screen.getByText('first')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Back' })).toHaveProperty('disabled', true)

  scrollTo(700)
  expect(screen.getByText('second')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Forward' })).toHaveProperty('disabled', true)

  screen.getByRole('button', { name: 'Back' }).click()
  expect(scrollIntoView).toHaveBeenCalledOnce()
})
