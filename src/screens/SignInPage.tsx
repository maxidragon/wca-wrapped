import { useEffect, useState } from 'react'
import { useMatch } from 'react-router-dom'
import { Face } from '../page/Face.tsx'
import { FittedHeading } from '../page/FittedHeading.tsx'
import { useTitle } from '../page/title.ts'
import { departToWca, type LoginOutcome } from '../session/login.ts'
import { Timer } from '../timer/Timer.tsx'

interface SignInPageProps {
  /** How signing in ends, when the reader has just come back from the WCA. */
  login: Promise<LoginOutcome> | null
}

export function SignInPage({ login }: SignInPageProps) {
  const [state, setState] = useState<LoginOutcome | 'waiting' | 'idle'>(login ? 'waiting' : 'idle')
  const personId = useMatch('/:personId/:year?')?.params.personId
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
  return (
    <main>
      <Face color="white" beat={{ value: '0.00', label: waiting ? 'signing in' : 'sign in' }}>
        <FittedHeading lines={['One', 'cubing', 'year']} maxWidth={270} />
        <p className="lead">
          {personId
            ? `Sign in with your WCA account to open the year of ${personId}.`
            : 'Sign in with your WCA account to open anybody’s year at competitions.'}
        </p>
        <button
          type="button"
          className="button"
          aria-disabled={waiting}
          onClick={() => {
            if (!waiting) window.location.assign(departToWca())
          }}
        >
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

function message(state: LoginOutcome | 'waiting' | 'idle'): string {
  switch (state) {
    case 'waiting':
      return 'Signing in.'
    case 'refused':
      return 'The WCA did not sign you in, because you did not allow it.'
    case 'failed':
      return 'Signing in did not work. Try again.'
    case 'idle':
    case 'signed-in':
      return ''
  }
}
