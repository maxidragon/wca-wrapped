import { useTitle } from '../page/title.ts'
import { TakeWithYou } from '../picture/TakeWithYou.tsx'
import { Timer } from '../timer/Timer.tsx'
import type { WrappedYear } from '../wrapped/format.ts'
import { Best } from './Best.tsx'
import { Credits } from './Credits.tsx'
import { Delegated } from './Delegated.tsx'
import { Misses } from './Misses.tsx'
import { Oddities } from './Oddities.tsx'
import { Opening } from './Opening.tsx'
import { People } from './People.tsx'
import { Ranks } from './Ranks.tsx'
import { Records } from './Records.tsx'
import { Season } from './Season.tsx'

/** The whole year of one person, one screen after another. */
export function WrappedPage({ year }: { year: WrappedYear }) {
  const { wrapped, exported_at } = year
  const competed = wrapped.competitions.length > 0
  useTitle(`${wrapped.person.name} ${wrapped.year} · WCA Wrapped`)
  return (
    <main>
      <Opening year={year} />
      {competed && (
        <>
          <Records wrapped={wrapped} />
          <Best wrapped={wrapped} />
          <People wrapped={wrapped} />
          <Misses wrapped={wrapped} />
          <Ranks wrapped={wrapped} />
          <Oddities wrapped={wrapped} />
        </>
      )}
      <Delegated wrapped={wrapped} />
      {competed && (
        <>
          <Season wrapped={wrapped} />
          <TakeWithYou wrapped={wrapped} />
        </>
      )}
      <Credits exportedAt={exported_at} />
      <Timer />
    </main>
  )
}
