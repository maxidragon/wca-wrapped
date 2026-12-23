import { plural } from './words.ts'

/** Centiseconds as "1:29:04", or "2:53" under an hour. */
export function duration(centiseconds: number): string {
  const total = Math.round(centiseconds / 100)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = twoDigits(total % 60)
  return hours > 0 ? `${hours}:${twoDigits(minutes)}:${seconds}` : `${minutes}:${seconds}`
}

/** Centiseconds as "1 hour and 29 minutes", or null when it is not a minute. */
export function durationInWords(centiseconds: number): string | null {
  const total = Math.round(centiseconds / MINUTE)
  const parts = [plural(Math.floor(total / 60), 'hour'), plural(total % 60, 'minute')]
  return total === 0 ? null : parts.filter((part) => !part.startsWith('0')).join(' and ')
}

const MINUTE = 6000

function twoDigits(value: number): string {
  return String(value).padStart(2, '0')
}
