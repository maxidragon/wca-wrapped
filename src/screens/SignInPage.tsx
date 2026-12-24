import { useEffect, useState } from 'react'
import { useMatch } from 'react-router-dom'
import { FittedHeading } from '../page/FittedHeading.tsx'
import { useTitle } from '../page/title.ts'
import { departToWca, type LoginOutcome } from '../session/login.ts'
import { Timer } from '../timer/Timer.tsx'
import { readWcaId } from '../wca/id.ts'
import { YEARS } from '../wrapped/years.ts'
import { LoadingPage } from './LoadingPage.tsx'
import { Welcome } from './Welcome.tsx'

interface SignInPageProps {
  /** How signing in ends, when the reader has just come back from the WCA. */
  login: Promise<LoginOutcome> | null
  /** The reader was signed in, and their session has run out. */
  expired: boolean
}

type State = LoginOutcome | 'waiting' | 'idle' | 'storage-blocked'

export function SignInPage({ login, expired }: SignInPageProps) {
  const [state, setState] = useState<State>(login ? 'waiting' : 'idle')
  const personId = readWcaId(useMatch('/:personId/:year?')?.params.personId ?? '')
  const waiting = state === 'waiting'
  const hasReturned = login !== null && !waiting
  useTitle(waiting ? 'WCA Wrapped' : 'Sign in · WCA Wrapped')

  useEffect(() => {
    let current = true
    login?.then((outcome) => {
      if (current) setState(outcome)
    })
    return () => {
      current = false
    }
  }, [login])

  // The page that was focused is gone, so a screen reader starts at the new one's heading.
  useEffect(() => {
    if (hasReturned) document.querySelector('h1')?.focus({ preventScroll: true })
  }, [hasReturned])

  if (waiting) return <LoadingPage personId={null} name={null} year={YEARS[0]} />

  const signIn = () => {
    try {
      window.location.assign(departToWca())
    } catch (error) {
      console.error(error)
      setState('storage-blocked')
    }
  }
  return (
    <main>
      <Welcome
        heading={<FittedHeading lines={['One', 'cubing', 'year']} maxWidth={270} />}
        lead={
          (expired ? 'Your session has run out. ' : '') +
          (personId
            ? `Sign in with your WCA account to open the year of ${personId}.`
            : 'Sign in with your WCA account to see your year at competitions.')
        }
        person={null}
        beat={{ value: '0.00', label: 'sign in' }}
      >
        <button type="button" className="button" onClick={signIn}>
          Sign in with WCA
        </button>
        <p className="sign-in-message" role="status">
          {message(state)}
        </p>
      </Welcome>
      <Timer />
    </main>
  )
}

function message(state: Exclude<State, 'waiting'>): string {
  switch (state) {
    case 'refused':
      return 'The WCA did not sign you in, because you did not allow it.'
    case 'busy':
      return 'Too many requests came from your network in the last minute. Wait a moment, then try again.'
    case 'storage-blocked':
      return 'Your browser does not let this page store anything, and signing in needs that.'
    case 'failed':
      return 'Signing in did not work. Try again.'
    case 'idle':
    case 'signed-in':
      return ''
  }
}
