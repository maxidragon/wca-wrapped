import { useTitle } from '../page/title.ts'
import { TakeWithYou } from '../picture/TakeWithYou.tsx'
import { Timer } from '../timer/Timer.tsx'
import type { WrappedYear } from '../wrapped/format.ts'
import { isBestSolve, openingSingle } from '../wrapped/improvements.ts'
import { Best } from './Best.tsx'
import { Comps } from './Comps.tsx'
import { Credits } from './Credits.tsx'
import { Misses } from './Misses.tsx'
import { MoreYears } from './MoreYears.tsx'
import { Nationals } from './Nationals.tsx'
import { Oddities } from './Oddities.tsx'
import { Opening } from './Opening.tsx'
import { People } from './People.tsx'
import { Ranks } from './Ranks.tsx'
import { Records } from './Records.tsx'
import { Season } from './Season.tsx'
import { Staffed } from './Staffed.tsx'

/** The whole year of one person, one screen after another. */
export function WrappedPage({ year }: { year: WrappedYear }) {
  const { wrapped, exported_at } = year
  const competed = wrapped.competitions.length > 0
  // The best solve tells the story of the record that it was, so the others come after it.
  const bestIsRecord = isBestSolve(openingSingle(wrapped), wrapped)
  useTitle(`${wrapped.person.name} ${wrapped.year} · WCA Wrapped`)
  return (
    <main>
      <Opening year={year} />
      {competed && (
        <>
          {bestIsRecord && <Best wrapped={wrapped} />}
          <Records wrapped={wrapped} />
          {!bestIsRecord && <Best wrapped={wrapped} />}
          <People wrapped={wrapped} />
          <Misses wrapped={wrapped} />
          <Nationals wrapped={wrapped} />
          <Ranks wrapped={wrapped} />
          <Oddities wrapped={wrapped} />
        </>
      )}
      <Staffed wrapped={wrapped} />
      {competed && (
        <>
          <Season wrapped={wrapped} />
          <Comps wrapped={wrapped} />
          <TakeWithYou wrapped={wrapped} />
        </>
      )}
      <MoreYears personId={wrapped.person.id} year={wrapped.year} />
      <Credits exportedAt={exported_at} />
      <Timer />
    </main>
  )
}
