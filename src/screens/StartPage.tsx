import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Avatar } from '../page/Avatar.tsx'
import { Face } from '../page/Face.tsx'
import { FittedHeading } from '../page/FittedHeading.tsx'
import { useTitle } from '../page/title.ts'
import { endSession, type Session } from '../session/session.ts'
import { peopleCount, regionName } from '../text/words.ts'
import { Timer } from '../timer/Timer.tsx'
import { MOST_FOUND, searchPeople, type FoundPerson } from '../wca/api.ts'
import { readWcaId } from '../wca/id.ts'
import { YEARS } from '../wrapped/api.ts'
import './start.css'

type Search =
  | { state: 'idle' }
  | { state: 'searching' | 'failed' }
  | { state: 'done'; name: string; people: FoundPerson[] }

const HEADING = ['One', 'cubing', 'year']
const [YEAR] = YEARS

export function StartPage({ session }: { session: Session }) {
  // Most people come for their own year first.
  const [text, setText] = useState(session.wcaId ?? '')
  const [search, setSearch] = useState<Search>({ state: 'idle' })
  const navigate = useNavigate()
  useTitle('WCA Wrapped')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (search.state === 'searching') return
    const name = text.trim()
    const id = readWcaId(name)
    if (id !== null) return navigate(`/${id}/${YEAR}`)
    if (name === '') return

    setSearch({ state: 'searching' })
    try {
      setSearch({ state: 'done', name, people: await searchPeople(name) })
    } catch (error) {
      console.error(error)
      setSearch({ state: 'failed' })
    }
  }

  return (
    <main>
      <Face color="white" beat={{ value: '0.00', label: 'ready' }}>
        <FittedHeading lines={HEADING} maxWidth={270} />
        <form onSubmit={submit}>
          <label className="search-field">
            Name or WCA ID
            <input
              value={text}
              onChange={(event) => setText(event.target.value)}
              // Typing somebody else's name then replaces the ID that was filled in.
              onFocus={(event) => event.target.select()}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
            />
          </label>
          <button className="button" aria-disabled={search.state === 'searching'}>
            Open {YEAR}
          </button>
        </form>
        <p className="search-message" role="status">
          {message(search)}
        </p>
        {search.state === 'done' && <FoundPeople people={search.people} />}
        <p className="start-note">
          For anyone who competed or delegated in {YEAR}. Signed in as {session.name}.
        </p>
        <button type="button" className="show-all" onClick={endSession}>
          Sign out
        </button>
      </Face>
      <Timer />
    </main>
  )
}

function message(search: Search): string {
  switch (search.state) {
    case 'idle':
      return ''
    case 'searching':
      return 'Searching.'
    case 'failed':
      return 'The WCA search did not answer. Try again, or type the WCA ID.'
    case 'done':
      return found(search.name, search.people.length)
  }
}

function found(name: string, count: number): string {
  if (count === 0) return `Nobody called “${name}” has a WCA ID.`
  if (count >= MOST_FOUND) {
    return `The first ${count} people the WCA search found. If yours is missing, type more of the name.`
  }
  return `${peopleCount(count)} found.`
}

function FoundPeople({ people }: { people: FoundPerson[] }) {
  if (people.length === 0) return null
  return (
    <ul className="found-people">
      {people.map((person) => (
        <li key={person.id}>
          <Link to={`/${person.id}/${YEAR}`}>
            <Avatar name={person.name} photo={person.photo} />
            <span>
              {person.name}
              <small>{[person.id, regionName(person.iso2)].filter(Boolean).join(', ')}</small>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
