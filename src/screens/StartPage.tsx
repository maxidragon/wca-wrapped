import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Avatar } from '../page/Avatar.tsx'
import { Face } from '../page/Face.tsx'
import { FittedHeading } from '../page/FittedHeading.tsx'
import { useTitle } from '../page/title.ts'
import { regionName } from '../text/words.ts'
import { Timer } from '../timer/Timer.tsx'
import { searchPeople, type FoundPerson } from '../wca/api.ts'
import { readWcaId } from '../wca/id.ts'
import { YEARS } from '../wrapped/api.ts'
import './start.css'

type Search =
  | { state: 'idle' }
  | { state: 'searching' | 'failed' }
  | { state: 'done'; name: string; people: FoundPerson[] }

const HEADING = ['One', 'cubing', 'year']
const [YEAR] = YEARS

export function StartPage() {
  const [text, setText] = useState('')
  const [search, setSearch] = useState<Search>({ state: 'idle' })
  const navigate = useNavigate()
  useTitle('WCA Wrapped')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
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
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
            />
          </label>
          <button className="button" disabled={search.state === 'searching'}>
            Open {YEAR}
          </button>
        </form>
        <div role="status">
          <SearchAnswer search={search} />
        </div>
        <p className="start-note">
          For anyone who competed or delegated in {YEAR}. No account needed.
        </p>
      </Face>
      <Timer />
    </main>
  )
}

const MESSAGES = {
  searching: 'Searching.',
  failed: 'The WCA search did not answer. Try again, or type the WCA ID.',
}

function SearchAnswer({ search }: { search: Search }) {
  if (search.state === 'idle') return null
  if (search.state !== 'done') return <p className="search-message">{MESSAGES[search.state]}</p>
  if (search.people.length === 0) {
    return <p className="search-message">Nobody called “{search.name}” has a WCA ID.</p>
  }
  return (
    <ul className="found-people">
      {search.people.map((person) => (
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
