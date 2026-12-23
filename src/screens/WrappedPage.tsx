import { useTitle } from '../page/title.ts'
import { Timer } from '../timer/Timer.tsx'
import type { WrappedYear } from '../wrapped/format.ts'
import { Opening } from './Opening.tsx'

/** The whole year of one person, one screen after another. */
export function WrappedPage({ year }: { year: WrappedYear }) {
  const { person, year: number } = year.wrapped
  useTitle(`${person.name} ${number} · WCA Wrapped`)
  return (
    <main>
      <Opening year={year} />
      <Timer />
    </main>
  )
}
