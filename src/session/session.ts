import { useMemo, useSyncExternalStore } from 'react'
import * as z from 'zod'

const KEY = 'wca-wrapped.session'

const Session = z.object({
  /** What the wca_db server asks for with every year. */
  token: z.string(),
  name: z.string(),
  /** Null for an account without a competition yet. */
  wcaId: z.string().nullable(),
})

export type Session = z.infer<typeof Session>

const listeners = new Set<() => void>()

/** The person who is signed in, or null. */
export function useSession(): Session | null {
  const stored = useSyncExternalStore(subscribe, readStored)
  return useMemo(() => {
    if (stored === null) return null
    // One kept by an older version of the page may lack something. Signing in again replaces it.
    return Session.safeParse(JSON.parse(stored)).data ?? null
  }, [stored])
}

export function startSession(session: Session): void {
  localStorage.setItem(KEY, JSON.stringify(session))
  tellListeners()
}

export function endSession(): void {
  localStorage.removeItem(KEY)
  tellListeners()
}

function readStored(): string | null {
  return localStorage.getItem(KEY)
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  // Fired when another tab signs in or out.
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function tellListeners(): void {
  for (const listener of listeners) listener()
}
