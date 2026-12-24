import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { FittedHeading } from '../page/FittedHeading.tsx'
import { useTitle } from '../page/title.ts'
import { departToWca, type LoginOutcome } from '../session/login.ts'
import { Timer } from '../timer/Timer.tsx'
import { readWcaId } from '../wca/id.ts'
import { YEARS } from '../wrapped/years.ts'
import { Welcome } from './Welcome.tsx'

interface StartPageProps {
  /** How signing in ended, when the reader has just come back from the WCA. */
  login: LoginOutcome | null
}

type Problem = Exclude<LoginOutcome, 'signed-in'> | 'storage-blocked' | 'not-an-id'

const MESSAGES: Record<Problem, string> = {
  refused: 'The WCA did not sign you in, because you did not allow it.',
  busy: 'Too many requests came from your network in the last minute. Wait a moment, then try again.',
  failed: 'Signing in did not work. Try again.',
  'storage-blocked':
    'Your browser does not let this page store anything, and signing in needs that. Your WCA ID works without it.',
  'not-an-id': 'That’s not a WCA ID. They look like 2017XMPL01.',
}

/** Where somebody who is not signed in says whose year to open. */
export function StartPage({ login }: StartPageProps) {
  const navigate = useNavigate()
  const [problem, setProblem] = useState<Problem | null>(login === 'signed-in' ? null : login)
  useTitle('WCA Wrapped')

  const signIn = () => {
    try {
      window.location.assign(departToWca())
    } catch (error) {
      console.error(error)
      setProblem('storage-blocked')
    }
  }
  const openYear = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const personId = readWcaId(String(new FormData(event.currentTarget).get('wca-id')))
    if (personId === null) return setProblem('not-an-id')
    navigate(`/${personId}/${YEARS[0]}`)
  }
  return (
    <main>
      <Welcome
        heading={<FittedHeading lines={['One', 'cubing', 'year']} maxWidth={270} />}
        lead="See your year at competitions."
        person={null}
        beat={{ value: '0.00', label: 'ready' }}
      >
        <button type="button" className="button" onClick={signIn}>
          Sign in with WCA
        </button>
        <form className="wca-id" onSubmit={openYear} noValidate>
          <label htmlFor="wca-id">or enter your WCA ID</label>
          <input
            id="wca-id"
            name="wca-id"
            placeholder="2017XMPL01"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            aria-invalid={problem === 'not-an-id'}
            aria-describedby="start-message"
          />
          <button type="submit" className="button">
            Go
          </button>
        </form>
        <p id="start-message" className="start-message" role="status">
          {problem && MESSAGES[problem]}
        </p>
      </Welcome>
      <Timer />
    </main>
  )
}
