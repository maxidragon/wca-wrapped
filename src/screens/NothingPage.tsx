import { Link } from 'react-router-dom'
import { Face } from '../page/Face.tsx'
import { FittedHeading } from '../page/FittedHeading.tsx'
import { useTitle } from '../page/title.ts'
import { TopBar } from '../page/TopBar.tsx'
import { monthAndYear } from '../text/dates.ts'
import { nameLines } from '../text/words.ts'
import { Timer } from '../timer/Timer.tsx'
import type { LastSeen } from '../wrapped/format.ts'

interface NothingPageProps {
  personId: string
  year: number
  person: LastSeen
}

export function NothingPage({ personId, year, person }: NothingPageProps) {
  useTitle(`${person?.name ?? personId} ${year} · WCA Wrapped`)
  return (
    <main>
      <Face color="white" beat={{ value: '0', label: `competitions in ${year}` }}>
        <TopBar personId={personId} />
        <FittedHeading lines={[...(person ? nameLines(person.name) : ['Nobody']), String(year)]} />
        <p className="lead">{explanation(personId, year, person)}</p>
        <Link to="/" className="button">
          Back to the start
        </Link>
      </Face>
      <Timer />
    </main>
  )
}

function explanation(personId: string, year: number, person: LastSeen): string {
  if (!person) return `Nobody has the WCA ID ${personId}.`
  const last = person.last_competition
  if (!last) return `No results in ${year}.`
  return `No results in ${year}. The last competition was ${last.name}, in ${monthAndYear(last.start)}.`
}
