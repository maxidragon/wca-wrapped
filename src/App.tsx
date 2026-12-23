import { useLayoutEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { SignInPage } from './screens/SignInPage.tsx'
import { StartPage } from './screens/StartPage.tsx'
import { YearPage } from './screens/YearPage.tsx'
import type { LoginOutcome } from './session/login.ts'
import { useSession } from './session/session.ts'

interface AppProps {
  /** How signing in ends, when the reader has just come back from the WCA. */
  login: Promise<LoginOutcome> | null
}

export function App({ login }: AppProps) {
  const session = useSession()
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  if (session === null) return <SignInPage login={login} />
  return (
    <Routes>
      <Route path="/:personId/:year?" element={<YearPage token={session.token} />} />
      <Route path="*" element={<StartPage session={session} />} />
    </Routes>
  )
}
