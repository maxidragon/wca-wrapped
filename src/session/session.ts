import { useMemo, useSyncExternalStore } from 'react'
import * as z from 'zod'
import { parseStored } from './stored.ts'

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
  return useMemo(() => parseStored(Session, stored), [stored])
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
  try {
    return localStorage.getItem(KEY)
  } catch {
    // A browser that blocks storage throws, and then nobody can be signed in.
    return null
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  // Fired when another tab signs in or out.
  window.addEventListener('storage', listener)
  // A page the browser brings back whole, on Back, has missed what other tabs did meanwhile.
  window.addEventListener('pageshow', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
    window.removeEventListener('pageshow', listener)
  }
}

function tellListeners(): void {
  for (const listener of listeners) listener()
}
