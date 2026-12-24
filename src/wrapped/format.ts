import * as z from 'zod'
import { latinName } from '../text/words.ts'

/**
 * The year of one person as the wca_db endpoint sends it.
 *
 * Times are in centiseconds, averages of Fewest Moves in hundredths of a move and Multi-Blind
 * in the encoding of the WCA export; `text/result.ts` turns them into text. An attempt of -1 is
 * a DNF and -2 a DNS. `competition` is an index into `competitions`. A part without enough data
 * is null: whether there is something to say was decided when the document was computed.
 */

const count = z.number().int().nonnegative()
const place = z.number().int().positive()
const result = z.number().int()
const competition = z.number().int().nonnegative()
const event = z.string()
const type = z.enum(['single', 'average'])

const personName = z.string().transform(latinName)
const person = z.object({ id: z.string(), name: personName })

/** Somebody the page has a sentence about. */
const mentioned = person.extend({
  /** Null for any other gender, for an unknown one, and in years computed before it was added. */
  gender: z.enum(['m', 'f']).nullable().default(null),
})

/**
 * wca_db sends "2026-12-22 00:00:15" in UTC without naming the zone, which a Date would take for
 * the visitor's own time.
 */
const exportTime = z
  .string()
  .transform((time) => {
    const written = time.replace(' ', 'T')
    return /(Z|[+-]\d\d:\d\d)$/.test(written) ? written : `${written}Z`
  })
  .pipe(z.iso.datetime({ offset: true }))

const Stop = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string(),
  country: z.string(),
  iso2: z.string(),
  start: z.iso.date(),
  end: z.iso.date(),
  /** Null when the competition was in several places at once. */
  lat: z.number().nullable(),
  lon: z.number().nullable(),
  new_place: z.boolean(),
  new_country: z.boolean(),
  /** Everybody with a result there. Years computed before it was added have none. */
  competitors: count.nullable().default(null),
  /** Personal records set there. */
  records: count,
  /** The best place in a final. */
  final: z.object({ event, place }).nullable(),
})

const Improvement = z.object({
  /** Null when there was no result before the year. */
  before: result.nullable(),
  now: result,
  count,
  competition,
  /** The round time `now` was the first to be under. */
  barrier: result.nullable(),
})

const Records = z.object({
  count,
  events: z.array(
    z.object({ event, single: Improvement.nullable(), average: Improvement.nullable() }),
  ),
  /** The longest run of competitions with a record each. */
  run: z.object({ first: competition, last: competition }).nullable(),
})

const RoundReference = z.object({
  competition,
  event,
  round: z.number().int().positive(),
  final: z.boolean(),
})

/** The attempts of one event in the order they were made, thinned out when there are many. */
const SolveList = z.object({
  total: count,
  values: z.array(result),
  /** Indices into `values` of the solves the page is about. */
  marked: z.array(count),
})

const BestSolve = RoundReference.extend({
  value: result,
  /** From 1. */
  attempt: z.number().int().positive(),
  attempts: z.array(result),
  average: result,
  place,
  of: count,
  /**
   * One for each scramble group, in order. The export does not say which group a competitor was
   * in; `ownScramble` asks the WCA.
   */
  scrambles: z.array(z.string()),
  /** Everybody's time on the scramble, when there was one for all: the first, last and nearest. */
  field: z
    .object({
      place,
      of: count,
      times: z.array(person.extend({ place, value: result })),
    })
    .nullable(),
  solves: SolveList,
  under: z
    .object({ limit: result, count, of: count, last_year_count: count, last_year_of: count })
    .nullable(),
  rolling: z.array(
    z.object({
      size: count,
      value: result,
      first: competition,
      last: competition,
      last_year: result.nullable(),
    }),
  ),
})

const Companion = mentioned.extend({
  competitions: count,
  rounds: count,
  /** Rounds the person finished ahead or behind; the rest were shared places. */
  ahead: count,
  behind: count,
  podiums: count,
})

const Rival = mentioned.extend({ rounds: count, behind: count })

const People = z.object({
  met: count,
  /** Not met at any competition of an earlier year. */
  new: count,
  /** Up to five people met at three competitions or more; often empty. */
  together: z.array(Companion),
  hardest: Rival.nullable(),
  /** Up to five people who were hard to beat, `hardest` first. Years computed before it have none. */
  rivals: z.array(Rival).default([]),
  /**
   * The best podium shared with the first of `together`, with everybody on it. A shared place makes
   * it two to four people. Years computed before it was added have none.
   */
  podium: z
    .object({ competition, event, places: z.array(person.extend({ place })) })
    .nullable()
    .default(null),
})

const Miss = RoundReference.extend({
  average: result,
  place,
  /** The last place that made it, and its average. A gap of 0 was decided by the best solve. */
  cut: place,
  cut_average: result,
  gap: result,
  /** Results around the cut, in order of place. */
  rows: z.array(mentioned.extend({ place, average: result })),
})

const NarrowWin = RoundReference.extend({ average: result, gap: result, other: personName })

const Misses = z.object({
  /** The closest one in each event, closest first. */
  closest: z.array(Miss),
  fourth_places: count,
  win: NarrowWin.nullable(),
  advance: NarrowWin.extend({ place, cut: place, other_place: place }).nullable(),
  climb: z.object({ competition, event, from: place, to: place }).nullable(),
})

const RankChange = z.object({ before: place.nullable(), now: place })

const Ranks = z.object({
  results: z.array(z.object({ event, type, world: RankChange, country: RankChange })),
  /** An event in which nobody of the country was faster in one week, Monday to Sunday. */
  week: z.object({ competition, event, value: result, of: count }).nullable(),
  world_records: z.array(
    z.object({ competition, event, type, value: result, name: personName }),
  ),
  /** The person's own, by competition. Years computed before it was added have none. */
  own_records: z
    .array(
      z.object({
        competition,
        event,
        type,
        value: result,
        mark: z.enum(['NR', 'AfR', 'AsR', 'ER', 'NAR', 'OcR', 'SAR', 'WR']),
      }),
    )
    .default([]),
})

const SolveCounts = z.object({
  /** The competition with the person's most solves. */
  busiest: z.object({ competition, solves: count }).nullable(),
  /** Competitions where nobody did more solves, and how many others did as many. Most solves first. */
  most_at: z.array(z.object({ competition, solves: count, sharing: count })),
  /** The place among everybody of the country by solves, when it is a high one. */
  country: z
    .object({ place, of: count, top: z.array(person.extend({ solves: count })).nonempty() })
    .nullable(),
})

/** Podiums at championships of the person's country, among its citizens only. */
const Nationals = z.object({
  podiums: z
    .array(z.object({ competition, event, place: z.number().int().min(1).max(3) }))
    .nonempty(),
  /** Podiums at nationals of earlier years. */
  earlier: count,
})

const Oddities = z.object({
  repeated: z
    .object({
      event,
      value: result,
      count,
      competitions: z.array(competition),
      solves: SolveList,
    })
    .nullable(),
  tightest: RoundReference.extend({ attempts: z.array(result), average: result }).nullable(),
  /** The fastest solve that was not the fastest of its average of five. */
  counting: RoundReference.extend({ value: result }).nullable(),
  /** How often each of the five attempts was the best of its round. */
  best_attempts: z.array(count).length(5).nullable(),
})

const Season = z.object({
  km: count,
  longest_break: z.object({ weeks: count, after: competition, before: competition }).nullable(),
})

/** Competitions the person was a Delegate of, or an organizer of, and who else was. */
const Staffed = z.object({
  competitions: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      city: z.string(),
      country: z.string(),
      iso2: z.string(),
      start: z.iso.date(),
      with: z.array(personName),
    }),
  ),
  with: z.array(person.extend({ competitions: count })),
})

const WrappedDocument = z.object({
  person: person.extend({ country: z.string(), iso2: z.string() }),
  year: z.number().int(),
  /** Nobody can have a new place or a new face in a year when everything is new. */
  first_year: z.boolean(),
  competitions: z.array(Stop),
  totals: z.object({
    rounds: count,
    solves: count,
    dnfs: count,
    finals: count,
    podiums: count,
    /** Centiseconds of every solve that has a time. */
    time: count,
  }),
  /** Events of the year, the one with the most solves first. */
  events: z.array(z.object({ event, solves: count, podiums: z.tuple([count, count, count]) })),
  records: Records,
  best: BestSolve.nullable(),
  people: People.nullable(),
  misses: Misses,
  ranks: Ranks,
  oddities: Oddities,
  /** Years computed before it was added have none. */
  solves: SolveCounts.nullable().default(null),
  /** Null without a podium, and in years computed before it was added. */
  nationals: Nationals.nullable().default(null),
  season: Season,
  delegated: Staffed.nullable(),
  /** Years computed before it was added have none. */
  organized: Staffed.nullable().default(null),
})

export const WrappedResponse = z.object({
  /** When the WCA made the export the year was computed from. */
  exported_at: exportTime.nullable(),
  wrapped: WrappedDocument,
})

export const NothingResponse = z.object({
  /** Null when nobody has the WCA ID. */
  person: person
    .extend({
      last_competition: z
        .object({ name: z.string(), city: z.string(), start: z.iso.date() })
        .nullable(),
    })
    .nullable(),
})

export type WrappedYear = z.infer<typeof WrappedResponse>
export type Wrapped = z.infer<typeof WrappedDocument>
export type LastSeen = z.infer<typeof NothingResponse>['person']
