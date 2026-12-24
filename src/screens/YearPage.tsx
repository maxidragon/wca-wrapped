import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import type { Session } from '../session/session.ts'
import { readWcaId } from '../wca/id.ts'
import { fetchWrapped, type WrappedAnswer } from '../wrapped/api.ts'
import { YEARS } from '../wrapped/years.ts'
import { FailedPage } from './FailedPage.tsx'
import { LoadingPage } from './LoadingPage.tsx'
import { NothingPage } from './NothingPage.tsx'
import { WrappedPage } from './WrappedPage.tsx'

interface YearPageProps {
  session: Session
  /** The server no longer takes the token of the session. */
  onExpired: () => void
}

export function YearPage({ session, onExpired }: YearPageProps) {
  const params = useParams()
  const [attempt, setAttempt] = useState(0)
  const id = readWcaId(params.personId ?? '')
  const year = Number(params.year ?? YEARS[0])

  if (id === null) return <Navigate to="/" replace />
  if (!YEARS.includes(year)) return <Navigate to={`/${id}/${YEARS[0]}`} replace />
  return (
    <LoadedYear
      key={`${id}/${year}/${attempt}`}
      personId={id}
      year={year}
      session={session}
      onExpired={onExpired}
      onRetry={() => setAttempt(attempt + 1)}
    />
  )
}

interface LoadedYearProps extends YearPageProps {
  personId: string
  year: number
  onRetry: () => void
}

function LoadedYear({ personId, year, session, onExpired, onRetry }: LoadedYearProps) {
  const { token, name, wcaId } = session
  const [answer, setAnswer] = useState<WrappedAnswer | { kind: 'loading' | 'failed' }>({
    kind: 'loading',
  })

  useEffect(() => {
    const controller = new AbortController()
    fetchWrapped(personId, year, token, controller.signal).then(setAnswer, (error: unknown) => {
      if (controller.signal.aborted) return
      console.error(error)
      setAnswer({ kind: 'failed' })
    })
    return () => controller.abort()
  }, [personId, year, token])

  useEffect(() => {
    if (answer.kind === 'signed-out') onExpired()
  }, [answer.kind, onExpired])

  // The page that was focused is gone, so a screen reader starts at the new one's heading.
  useEffect(() => {
    if (answer.kind !== 'loading') document.querySelector('h1')?.focus({ preventScroll: true })
  }, [answer.kind])

  switch (answer.kind) {
    case 'loading':
    case 'signed-out':
      return <LoadingPage personId={personId} name={personId === wcaId ? name : null} year={year} />
    case 'busy':
    case 'failed':
      return <FailedPage personId={personId} busy={answer.kind === 'busy'} onRetry={onRetry} />
    case 'nothing':
      return <NothingPage personId={personId} year={year} person={answer.person} />
    case 'found':
      return <WrappedPage year={answer.year} />
  }
}
