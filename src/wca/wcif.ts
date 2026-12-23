import * as z from 'zod'
import { latinName } from '../text/words.ts'
import { WCA_API } from './api.ts'

/** The major version of the format this file reads. The plain address moves on without notice. */
const VERSION = 2

/** A large competition is megabytes, and the WCA puts them together on request. */
const LONGEST_WAIT_MS = 90_000

const Group = z.object({
  id: z.number().int(),
  activityCode: z.string(),
  startTime: z.iso.datetime(),
})

/** The part of a competition's WCIF that tells who solved what, and in which group. */
const Wcif = z.object({
  formatVersion: z.string().startsWith(`${VERSION}.`),
  persons: z.array(
    z.object({
      name: z.string().transform(latinName),
      wcaId: z.string().nullable(),
      /** Null for somebody who is not registered, such as an organizer. */
      registrantId: z.number().int().nullable(),
      assignments: z
        .array(z.object({ activityId: z.number().int(), assignmentCode: z.string() }))
        .nullish(),
    }),
  ),
  events: z.array(
    z.object({
      rounds: z.array(
        z.object({
          id: z.string(),
          results: z.array(
            z.object({
              personId: z.number().int(),
              attempts: z.array(z.object({ value: z.number().int() })),
            }),
          ),
        }),
      ),
    }),
  ),
  schedule: z.object({
    venues: z.array(
      z.object({
        rooms: z.array(z.object({ activities: z.array(z.object({ childActivities: z.array(Group) })) })),
      }),
    ),
  }),
})

export type Wcif = z.infer<typeof Wcif>

export async function fetchWcif(competitionId: string, signal: AbortSignal): Promise<Wcif> {
  const address = `${WCA_API}/competitions/${competitionId}/wcif/version/${VERSION}`
  const response = await fetch(address, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(LONGEST_WAIT_MS)]),
  })
  if (!response.ok) throw new Error(`The WCA answered ${response.status} for a competition.`)
  return Wcif.parse(await response.json())
}
