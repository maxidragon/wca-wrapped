import { useEffect, useState } from 'react'
import { useMatch } from 'react-router-dom'
import { Face } from '../page/Face.tsx'
import { FittedHeading } from '../page/FittedHeading.tsx'
import { useTitle } from '../page/title.ts'
import { departToWca, type LoginOutcome } from '../session/login.ts'
import { Timer } from '../timer/Timer.tsx'
import { readWcaId } from '../wca/id.ts'
import './start.css'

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
  useTitle('Sign in · WCA Wrapped')

  useEffect(() => {
    let current = true
    login?.then((outcome) => {
      if (current) setState(outcome)
    })
    return () => {
      current = false
    }
  }, [login])

  const waiting = state === 'waiting'
  const signIn = () => {
    if (waiting) return
    try {
      window.location.assign(departToWca())
    } catch (error) {
      console.error(error)
      setState('storage-blocked')
    }
  }
  return (
    <main>
      <Face color="white" beat={{ value: '0.00', label: 'sign in' }}>
        <FittedHeading lines={['One', 'cubing', 'year']} maxWidth={270} />
        <p className="lead">
          {expired && 'Your session has run out. '}
          {personId
            ? `Sign in with your WCA account to open the year of ${personId}.`
            : 'Sign in with your WCA account to open anybody’s year at competitions.'}
        </p>
        <button type="button" className="button" aria-disabled={waiting} onClick={signIn}>
          Sign in with WCA
        </button>
        <p className="search-message" role="status">
          {message(state)}
        </p>
        <p className="start-note">This page only gets to see your public WCA profile.</p>
      </Face>
      <Timer />
    </main>
  )
}

function message(state: State): string {
  switch (state) {
    case 'waiting':
      return 'Signing in.'
    case 'refused':
      return 'The WCA did not sign you in, because you did not allow it.'
    case 'busy':
      return 'Too many people signed in from your network in the last minute. Wait a moment, then try again.'
    case 'storage-blocked':
      return 'Your browser does not let this page store anything, and signing in needs that.'
    case 'failed':
      return 'Signing in did not work. Try again.'
    case 'idle':
    case 'signed-in':
      return ''
  }
}
