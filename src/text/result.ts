import { duration } from './duration.ts'

export type ResultType = 'single' | 'average'

const MINUTE = 6000
/** Ten minutes and more are measured to the second. */
const WHOLE_SECONDS_FROM = 10 * MINUTE

/** A result as the WCA writes it: "5.97", "1:02.34", "24", "24.33", "11/12 48:30" or "DNF". */
export function formatResult(event: string, type: ResultType, value: number): string {
  if (value === -1) return 'DNF'
  if (value === -2) return 'DNS'
  if (event === '333fm') return type === 'single' ? String(value) : hundredths(value)
  if (event === '333mbf') return formatMultiBlind(value)
  return formatTime(value)
}

/** Centiseconds as "5.97" or "1:02.34". */
export function formatTime(centiseconds: number): string {
  if (centiseconds >= WHOLE_SECONDS_FROM) return duration(centiseconds)
  if (centiseconds < MINUTE) return hundredths(centiseconds)
  const rest = hundredths(centiseconds % MINUTE).padStart(5, '0')
  return `${Math.floor(centiseconds / MINUTE)}:${rest}`
}

/** A round time without its zeros: "6 seconds" or "1:30". */
export function formatLimit(limit: number): string {
  return limit < MINUTE ? `${limit / 100} seconds` : duration(limit)
}

/** How far apart two averages of the event are, in its unit. */
export function formatGap(event: string, gap: number): { value: string; unit: string } {
  const value = event === '333fm' ? hundredths(gap) : formatTime(gap)
  if (event === '333fm') return { value, unit: 'moves' }
  return { value, unit: gap < MINUTE ? 'seconds' : 'minutes' }
}

/** The digits for the timer, whose seven segments can write DNF only as "dnF". */
export function timerDigits(value: number): string {
  return value < 0 ? 'dnF' : formatTime(value)
}

function hundredths(value: number): string {
  return (value / 100).toFixed(2)
}

/** The export packs a result as DDTTTTTMM: 99 minus the points, the seconds, the cubes missed. */
function formatMultiBlind(value: number): string {
  const missed = value % 100
  const seconds = Math.floor(value / 100) % 100_000
  const points = 99 - Math.floor(value / 10_000_000)
  const solved = points + missed
  const cubes = `${solved}/${solved + missed}`
  return seconds === UNKNOWN_TIME ? cubes : `${cubes} ${duration(seconds * 100)}`
}

const UNKNOWN_TIME = 99_999
