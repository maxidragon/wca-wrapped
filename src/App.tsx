import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { LoadingPage } from './screens/LoadingPage.tsx'
import { NoWcaIdPage } from './screens/NoWcaIdPage.tsx'
import { StartPage } from './screens/StartPage.tsx'
import { YearPage } from './screens/YearPage.tsx'
import type { LoginOutcome } from './session/login.ts'
import { useSession, type Session } from './session/session.ts'
import { YEARS } from './wrapped/years.ts'

interface AppProps {
  /** How signing in ends, when the reader has just come back from the WCA. */
  login: Promise<LoginOutcome> | null
}

export function App({ login }: AppProps) {
  const session = useSession()
  const [loginToReport, setLoginToReport] = useState(login)
  const [outcome, setOutcome] = useState<LoginOutcome | null>(null)
  const { pathname } = useLocation()
  const signedIn = session !== null
  const waiting = !signedIn && loginToReport !== null && outcome === null

  // Whoever comes back to the start later, from a year or by signing out, must not read how this
  // login ended.
  const hasMovedOn = signedIn || (!waiting && pathname !== '/')
  if (hasMovedOn && loginToReport !== null) setLoginToReport(null)

  useEffect(() => {
    let current = true
    loginToReport?.then((ended) => {
      if (current) setOutcome(ended)
    })
    return () => {
      current = false
    }
  }, [loginToReport])

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  // What the reader has just used, or the page they were on, is gone, so a screen reader starts at
  // the heading of the new one.
  const place = `${signedIn} ${waiting} ${pathname}`
  const lastPlace = useRef(place)
  useEffect(() => {
    if (lastPlace.current === place) return
    lastPlace.current = place
    document.querySelector('h1')?.focus({ preventScroll: true })
  }, [place])

  if (waiting) return <LoadingPage personId={null} name={null} year={YEARS[0]} />
  return (
    <Routes>
      <Route path="/:personId/:year?" element={<YearPage session={session} />} />
      <Route
        path="*"
        element={
          session ? <OwnYear session={session} /> : <StartPage login={loginToReport && outcome} />
        }
      />
    </Routes>
  )
}

/** On the way to the year of whoever has signed in, when they have a WCA ID to find it by. */
function OwnYear({ session: { wcaId, name } }: { session: Session }) {
  const [year] = YEARS
  if (wcaId === null) return <NoWcaIdPage name={name} />
  return (
    <>
      <LoadingPage personId={wcaId} name={name} year={year} />
      <Navigate to={`/${wcaId}/${year}`} replace />
    </>
  )
}
