export function number(value: number): string {
  return value.toLocaleString('en-GB')
}

/** "1 podium", "2 podiums", with a space that keeps the two on one line. */
export function plural(count: number, noun: string): string {
  return `${number(count)}\u00a0${noun}${count === 1 ? '' : 's'}`
}

/** The WCA keeps a name in the person's own script after the Latin one, in brackets. */
export function latinName(name: string): string {
  return name.replace(/\s*\(.*\)$/, '')
}

/** The name in capitals-sized type: at most three lines, as even as its words allow. */
export function nameLines(name: string): string[] {
  const words = name.split(/\s+/)
  if (words.length <= 3) return words
  let best = [name]
  for (let first = 1; first < words.length - 1; first++) {
    for (let second = first + 1; second < words.length; second++) {
      const lines = [
        words.slice(0, first),
        words.slice(first, second),
        words.slice(second),
      ].map((line) => line.join(' '))
      if (longest(lines) < longest(best)) best = lines
    }
  }
  return best
}

function longest(lines: string[]): number {
  return Math.max(...lines.map((line) => line.length))
}

const REGIONS = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' })

/** Null for the WCA's own codes, such as the one for competitions in several countries. */
export function regionName(iso2: string): string | null {
  return REGIONS.of(iso2) ?? null
}
