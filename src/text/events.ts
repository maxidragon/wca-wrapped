interface EventNames {
  name: string
  /** For the middle of a sentence and the display of the timer. */
  short: string
}

const EVENTS: Record<string, EventNames> = {
  '222': { name: '2x2x2', short: '2x2' },
  '333': { name: '3x3x3', short: '3x3' },
  '444': { name: '4x4x4', short: '4x4' },
  '555': { name: '5x5x5', short: '5x5' },
  '666': { name: '6x6x6', short: '6x6' },
  '777': { name: '7x7x7', short: '7x7' },
  '333bf': { name: '3x3x3 Blindfolded', short: '3BLD' },
  '444bf': { name: '4x4x4 Blindfolded', short: '4BLD' },
  '555bf': { name: '5x5x5 Blindfolded', short: '5BLD' },
  '333mbf': { name: '3x3x3 Multi-Blind', short: 'Multi-Blind' },
  '333fm': { name: 'Fewest Moves', short: 'Fewest Moves' },
  '333oh': { name: '3x3x3 One-Handed', short: 'OH' },
  clock: { name: 'Clock', short: 'Clock' },
  minx: { name: 'Megaminx', short: 'Megaminx' },
  pyram: { name: 'Pyraminx', short: 'Pyraminx' },
  skewb: { name: 'Skewb', short: 'Skewb' },
  sq1: { name: 'Square-1', short: 'Square-1' },
}

/** An event the WCA adds later is called by its ID until it is named here. */
export function eventName(event: string): string {
  return EVENTS[event]?.name ?? event
}

export function shortEventName(event: string): string {
  return EVENTS[event]?.short ?? event
}

const MEAN_OF_THREE = new Set(['666', '777', '333fm', '444bf', '555bf', '333mbf'])

/** What the average of the event is called: of three attempts, nothing is dropped. */
export function averageName(event: string): 'Mean' | 'Average' {
  return MEAN_OF_THREE.has(event) ? 'Mean' : 'Average'
}

/** "final" or "second round". */
export function roundName({ round, final }: { round: number; final: boolean }): string {
  if (final) return 'final'
  return `${['first', 'second', 'third'][round - 1] ?? `${round}th`} round`
}
