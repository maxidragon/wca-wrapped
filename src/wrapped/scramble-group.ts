import type { Wcif } from '../wca/wcif.ts'
import type { Wrapped } from './format.ts'

type BestSolve = NonNullable<Wrapped['best']>
type Field = NonNullable<BestSolve['field']>

/** The times of one group, as far as the competition says who was in it. */
export interface OwnField extends Field {
  /** People with a time on this attempt whose group is unknown, so they are not in `times`. */
  ungrouped: number
  /** The best time among those, or null when there are none. */
  fastestUngrouped: number | null
}

/** Whether the place of a time holds even if everybody without a group was in this one. */
export function isPlaceCertain({ fastestUngrouped }: OwnField, value: number): boolean {
  return fastestUngrouped === null || fastestUngrouped >= value
}

export interface OwnScramble {
  /** From 1, as the competition numbered its groups. */
  group: number
  scramble: string
  /** Null when the results do not have the solve where it should be. */
  field: OwnField | null
}

interface Group {
  number: number
  /** Index into the scrambles of the round. */
  scramble: number
}

/**
 * The scramble of the best solve when its round had several, by the group the competition put
 * the person in. Null when that does not say it for certain.
 */
export function ownScramble(best: BestSolve, personId: string, wcif: Wcif): OwnScramble | null {
  const roundId = `${best.event}-r${best.round}`
  const groups = groupsOf(wcif, roundId, best.scrambles.length)
  const person = wcif.persons.find(({ wcaId }) => wcaId === personId)
  if (!groups || !person) return null
  const own = groupOf(person, groups)
  if (!own) return null
  return {
    group: own.number,
    scramble: best.scrambles[own.scramble],
    field: fieldOf(wcif, roundId, groups, own, best, personId),
  }
}

/** The groups of a round by activity, or null when they do not match its scrambles. */
function groupsOf(wcif: Wcif, roundId: string, scrambles: number): Map<number, Group> | null {
  const activities = wcif.schedule.venues
    .flatMap(({ rooms }) => rooms)
    .flatMap(({ activities }) => activities)
    .flatMap(({ childActivities }) => childActivities)
    .flatMap(({ id, activityCode, startTime }) => {
      const [, round, number] = /^(\w+-r\d+)-g(\d+)$/.exec(activityCode) ?? []
      return round === roundId ? [{ id, number: Number(number), start: Date.parse(startTime) }] : []
    })
  const numbers = ascending(activities.map(({ number }) => number))
  if (numbers.length === scrambles) {
    return new Map(
      activities.map(({ id, number }) => [id, { number, scramble: numbers.indexOf(number) }]),
    )
  }
  // Groups on different stages at the same time are numbered apart but share their scrambles.
  const starts = ascending(activities.map(({ start }) => start))
  if (starts.length !== scrambles) return null
  return new Map(
    activities.map(({ id, number, start }) => [id, { number, scramble: starts.indexOf(start) }]),
  )
}

function ascending(values: number[]): number[] {
  return [...new Set(values)].sort((a, b) => a - b)
}

function groupOf({ assignments }: Wcif['persons'][number], groups: Map<number, Group>): Group | null {
  const assigned = (assignments ?? []).flatMap(({ activityId, assignmentCode }) => {
    const group = assignmentCode === 'competitor' ? groups.get(activityId) : undefined
    return group ?? []
  })
  const [first] = assigned
  if (!first || assigned.some(({ scramble }) => scramble !== first.scramble)) return null
  return first
}

/** Everybody's time on the scramble: the first three, the neighbours and the last. */
function fieldOf(
  wcif: Wcif,
  roundId: string,
  groups: Map<number, Group>,
  own: Group,
  { attempt, value: ownValue }: BestSolve,
  personId: string,
): OwnField | null {
  const round = wcif.events.flatMap(({ rounds }) => rounds).find(({ id }) => id === roundId)
  if (!round) return null
  const people = new Map(wcif.persons.map((person) => [person.registrantId, person]))
  const entries = round.results.flatMap(({ personId: registrant, attempts }) => {
    const value = attempts[attempt - 1]?.value ?? 0
    if (value <= 0) return []
    const person = people.get(registrant)
    return [{ registrant, person, value, group: person ? groupOf(person, groups) : null }]
  })
  const ungrouped = entries.flatMap(({ group, value }) => (group === null ? [value] : []))
  const times = entries.flatMap(({ registrant, person, value, group }) =>
    person && group?.scramble === own.scramble
      ? // Somebody at a first competition had no WCA ID yet when the WCIF was made.
        [{ id: person.wcaId ?? `registrant-${registrant}`, name: person.name, value }]
      : [],
  )
  // Of equal times the person's own goes first, as in the fields that come from wca_db.
  times.sort((a, b) => a.value - b.value || Number(b.id === personId) - Number(a.id === personId))
  const at = times.findIndex(({ id }) => id === personId)
  // Results that disagree with the page would put a wrong place on it.
  if (at === -1 || times[at].value !== ownValue) return null
  const placeOf = (value: number) => times.findIndex((time) => time.value === value) + 1
  const shown = new Set([0, 1, 2, at - 1, at, at + 1, times.length - 1])
  return {
    place: placeOf(ownValue),
    of: times.length,
    ungrouped: ungrouped.length,
    fastestUngrouped: ungrouped.length === 0 ? null : Math.min(...ungrouped),
    times: times.flatMap((time, index) =>
      shown.has(index) ? [{ ...time, place: placeOf(time.value) }] : [],
    ),
  }
}
