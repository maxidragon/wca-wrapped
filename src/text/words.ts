export function number(value: number): string {
  return value.toLocaleString('en-GB')
}

/** "1 podium", "2 podiums", with a space that keeps the two on one line. */
export function plural(count: number, noun: string): string {
  return `${number(count)}\u00a0${noun}${count === 1 ? '' : 's'}`
}

/** "1 person", "12 people". */
export function peopleCount(count: number): string {
  return `${number(count)}\u00a0${count === 1 ? 'person' : 'people'}`
}

const ORDINAL_RULES = new Intl.PluralRules('en', { type: 'ordinal' })
const ORDINAL_ENDINGS: Record<string, string> = { one: 'st', two: 'nd', few: 'rd', other: 'th' }

/** "1st", "22nd", "113th". */
export function ordinal(place: number): string {
  return `${number(place)}${ORDINAL_ENDINGS[ORDINAL_RULES.select(place)]}`
}

/** "once", "twice", "3 times". */
export function times(count: number): string {
  if (count === 1) return 'once'
  if (count === 2) return 'twice'
  return `${number(count)}\u00a0times`
}

/** "Brno, Ghent and Lyon". */
export function list(items: string[]): string {
  return LIST.format(items)
}

const LIST = new Intl.ListFormat('en-GB', { type: 'conjunction' })

/** The name of a country inside a sentence: "Poland", "the Netherlands". */
export function countryInText(name: string): string {
  // "Hong Kong, China" would be two countries in a list.
  const inText = name.replace(/, (.+)$/, ' ($1)')
  return NEEDS_ARTICLE.test(inText) ? `the ${inText}` : inText
}

const NEEDS_ARTICLE =
  /^(United |Netherlands|Philippines|Bahamas|Gambia|Maldives|Comoros)|Republic|Islands|Emirates/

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
