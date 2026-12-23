/** Centiseconds as "1:29:04", or "2:53" under an hour. */
export function duration(centiseconds: number): string {
  const total = Math.round(centiseconds / 100)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = twoDigits(total % 60)
  return hours > 0 ? `${hours}:${twoDigits(minutes)}:${seconds}` : `${minutes}:${seconds}`
}

function twoDigits(value: number): string {
  return String(value).padStart(2, '0')
}
