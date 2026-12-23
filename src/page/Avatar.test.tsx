import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { Avatar } from './Avatar.tsx'

it('shows initials without a photo, from the Latin name', () => {
  render(<Avatar name="Ida Maria Norvell (伊达)" photo={null} />)
  expect(screen.getByText('IN')).toBeTruthy()
})

it('falls back to initials when the photo does not load', () => {
  const { container } = render(<Avatar name="Ida" photo="https://example.org/a.png" />)
  const photo = container.querySelector('img')
  if (!photo) throw new Error('There is no photo.')
  fireEvent.error(photo)
  expect(screen.getByText('I')).toBeTruthy()
})
