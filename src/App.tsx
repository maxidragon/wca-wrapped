import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { LoadingPage } from './screens/LoadingPage.tsx'
import { SignInPage } from './screens/SignInPage.tsx'
import { StartPage } from './screens/StartPage.tsx'
import { YearPage } from './screens/YearPage.tsx'
import type { LoginOutcome } from './session/login.ts'
import { OWN_YEAR } from './session/own-year.ts'
import { endSession, useSession, type Session } from './session/session.ts'
import { YEARS } from './wrapped/api.ts'

interface AppProps {
  /** How signing in ends, when the reader has just come back from the WCA. */
  login: Promise<LoginOutcome> | null
}

export function App({ login }: AppProps) {
  const session = useSession()
  const [loginToReport, setLoginToReport] = useState(login)
  const [expiredToken, setExpiredToken] = useState<string | null>(null)
  const { pathname } = useLocation()

  // Whoever signs out later must not read how this login ended.
  if (session !== null && loginToReport !== null) setLoginToReport(null)
  if (session !== null && expiredToken !== null && session.token !== expiredToken) {
    setExpiredToken(null)
  }

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  // The button that signed the reader out, or the page they were on, is gone, so a screen reader
  // starts at the heading of the new one.
  const signedIn = session !== null
  const wasSignedIn = useRef(signedIn)
  useEffect(() => {
    if (wasSignedIn.current === signedIn) return
    wasSignedIn.current = signedIn
    document.querySelector('h1')?.focus({ preventScroll: true })
  }, [signedIn])

  if (session === null) {
    return <SignInPage login={loginToReport} expired={expiredToken !== null} />
  }
  const expire = () => {
    setExpiredToken(session.token)
    endSession()
  }
  return (
    <Routes>
      <Route path={OWN_YEAR} element={<OwnYear session={session} />} />
      <Route
        path="/:personId/:year?"
        element={<YearPage session={session} onExpired={expire} />}
      />
      <Route path="*" element={<StartPage session={session} />} />
    </Routes>
  )
}

/** On the way to the year of whoever has signed in, or to the start without a WCA ID. */
function OwnYear({ session: { wcaId, name } }: { session: Session }) {
  const [year] = YEARS
  if (wcaId === null) return <Navigate to="/" replace />
  return (
    <>
      <LoadingPage personId={wcaId} name={name} year={year} />
      <Navigate to={`/${wcaId}/${year}`} replace />
    </>
  )
}
