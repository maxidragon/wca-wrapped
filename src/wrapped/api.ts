import { NothingResponse, WrappedResponse, type LastSeen, type WrappedYear } from './format.ts'

/** The years wca_db has computed, newest first. */
export const YEARS = [2026]

export type WrappedAnswer =
  | { kind: 'found'; year: WrappedYear }
  /** `person` is null when nobody has the WCA ID. */
  | { kind: 'nothing'; person: LastSeen }
  | { kind: 'busy' }
  /** The session has run out. */
  | { kind: 'signed-out' }

export const WCA_DB_URL = import.meta.env.VITE_WCA_DB_URL ?? ''

export async function fetchWrapped(
  personId: string,
  year: number,
  token: string,
  signal: AbortSignal,
): Promise<WrappedAnswer> {
  const response = await fetch(`${WCA_DB_URL}/api/wrapped/${personId}/${year}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  })
  if (response.status === 401) return { kind: 'signed-out' }
  if (response.status === 429) return { kind: 'busy' }
  if (response.status === 404) {
    return { kind: 'nothing', person: NothingResponse.parse(await response.json()).person }
  }
  if (!response.ok) throw new Error(`The wca_db server answered ${response.status}.`)
  return { kind: 'found', year: WrappedResponse.parse(await response.json()) }
}
