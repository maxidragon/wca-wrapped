import type { FaceColor } from '../page/Face.tsx'
import { Story, type Scene } from '../page/Story.tsx'
import { TOP } from '../page/top.ts'
import { TopList } from '../page/TopList.tsx'
import { few, list, noun, number, plural } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { thisYear } from '../wrapped/years.ts'
import { Group } from './Group.tsx'
import { Pair } from './Pair.tsx'

type Role = 'delegated' | 'organized'
type Work = NonNullable<Wrapped[Role]>

/** More names than this are a list. */
const MOST_NAMES = 3

/** The competitions the person was a Delegate of, then those they organized, and with whom. */
export function Staffed({ wrapped }: { wrapped: Wrapped }) {
  const { delegated, organized, person, competitions, year } = wrapped
  const competed = competitions.length > 0
  return (
    <>
      {delegated && (
        <Part
          role="delegated"
          color="green"
          work={delegated}
          person={person}
          year={year}
          opening={competed ? 'also' : 'only'}
        />
      )}
      {organized && (
        <Part
          role="organized"
          color="blue"
          work={organized}
          person={person}
          year={year}
          opening={delegated ? 'next' : competed ? 'also' : 'only'}
        />
      )}
    </>
  )
}

interface PartProps {
  role: Role
  color: FaceColor
  work: Work
  person: Wrapped['person']
  year: number
  /** Whether it comes after competing, after the other role, or is all there was. */
  opening: keyof typeof OPENINGS
}

const OPENINGS = {
  also: (did: string) => `And you didn’t only compete. You ${did}.`,
  next: (did: string) => `And you ${did}.`,
  only: (did: string, year: number) => `You ${did} ${thisYear(year)}.`,
}

function Part({ role, color, work, person, year, opening }: PartProps) {
  const count = work.competitions.length
  const [closest, ...others] = work.with
  const scenes: Scene[] = [
    {
      beats: [
        {
          text: OPENINGS[opening](`${role} ${plural(count, 'comp')}`, year),
          value: String(count),
          label: `${noun(count, 'comp')} ${role}`,
        },
      ],
    },
  ]
  if (closest) {
    // A top in which everybody has one competition is no top.
    const top = others.length > 0 && closest.competitions > 1 ? work.with.slice(0, TOP) : null
    const level = levelWithClosest(work)
    const beat = {
      value: String(closest.competitions),
      label: `${role} with ${level.length > 1 ? 'each of them' : closest.name}`,
    }
    scenes.push({
      beats: [
        {
          text: withClosest(work, role),
          ...(others.length > 0 &&
            !top && { note: `You also worked with ${names(others.map(({ name }) => name))}.` }),
          ...beat,
        },
      ],
      picture: level.length > 1 ? <Group people={level.slice(0, TOP)} /> : <Pair people={[person, closest]} />,
      snug: true,
    })
    if (top && level.length < top.length) {
      scenes.push({
        beats: [
          {
            text:
              work.with.length > TOP
                ? `The ${TOP} people you ${role} with the most.`
                : `Everyone you ${role} with.`,
            ...beat,
          },
        ],
        picture: (
          <TopList
            of="people"
            rows={top.map((other) => ({
              ...other,
              value: String(other.competitions),
              score: other.competitions,
            }))}
          />
        ),
      })
    }
  }
  return <Story color={color} scenes={scenes} />
}

/** Everybody with as many competitions as the first one. With one each, nobody stands out. */
function levelWithClosest({ with: all }: Work): Work['with'] {
  const [closest] = all
  if (closest.competitions === 1) return [closest]
  return all.filter((other) => other.competitions === closest.competitions)
}

function withClosest(work: Work, role: Role): string {
  const { competitions } = work
  const level = levelWithClosest(work)
  const [{ name, competitions: shared }] = level
  if (level.length > 1) {
    const who = level.length > TOP ? `${number(level.length)} people` : `These ${few(level.length)}`
    return shared === competitions.length
      ? `${who} were there with you every time.`
      : `${who} were each there with you for ${number(shared)} of them.`
  }
  if (competitions.length === 1) return `${name} ${role} it with you.`
  if (shared === competitions.length) return `${name} was there with you every time.`
  return `${name} was there with you for ${number(shared)} of them.`
}

function names(all: string[]): string {
  // One more name takes no more room than "1 other".
  if (all.length <= MOST_NAMES + 1) return list(all)
  return list([...all.slice(0, MOST_NAMES), plural(all.length - MOST_NAMES, 'other')])
}
