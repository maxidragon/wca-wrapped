import { Crowd } from '../page/Crowd.tsx'
import { Story, type Scene, type StoryBeat } from '../page/Story.tsx'
import { TOP } from '../page/top.ts'
import { TopList } from '../page/TopList.tsx'
import { shortEventName } from '../text/events.ts'
import { few, noun, number, plural, subject, times } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { YEARS } from '../wrapped/years.ts'
import { Group } from './Group.tsx'
import { Pair } from './Pair.tsx'
import { Podium } from './Podium.tsx'
import { RoundTiles } from './RoundTiles.tsx'

type Met = NonNullable<Wrapped['people']>
type Companion = Met['together'][number]
type Rival = NonNullable<Met['hardest']>
type SharedPodium = NonNullable<Met['podium']>
type Person = Wrapped['person']

/** Fewer rounds than this say nothing about who is ahead. */
const FEWEST_ROUNDS = 10

export function People({ wrapped }: { wrapped: Wrapped }) {
  const { people, person, competitions, year } = wrapped
  if (!people) return null
  // In a first year everybody is new, which says nothing.
  const newPeople = wrapped.first_year ? 0 : people.new
  // Somebody met once is no more than everybody else.
  const companion = people.together.find((other) => other.competitions > 1) ?? null
  const { hardest } = people
  const scenes: Scene[] = [
    {
      beats: crowdBeats(people.met, newPeople, competitions.length),
      picture: <Crowd count={people.met} marked={newPeople} />,
    },
  ]
  if (companion) {
    scenes.push(...companionScenes(companion, wrapped, people))
  }
  if (hardest && hardest.id !== companion?.id) {
    scenes.push(...rivalScenes(hardest, person, year), ...rivalsTop(people.rivals))
  }
  return <Story color="blue" scenes={scenes} />
}

function crowdBeats(met: number, newPeople: number, competitions: number): StoryBeat[] {
  const people = met === 1 ? 'person' : 'people'
  const everybody = {
    text: `You shared your ${noun(competitions, 'comp')} with ${number(met)} ${people}.`,
    value: String(met),
    label: `${people} at your ${noun(competitions, 'comp')}`,
  }
  if (newPeople === 0) return [everybody]
  return [
    everybody,
    {
      text: newPeople === 1 ? 'One of them was a new face.' : `${number(newPeople)} were new faces.`,
      value: String(newPeople),
      label: newPeople === 1 ? 'new face' : 'new faces',
    },
  ]
}

/** Says how often before it says who, and then who else there was. */
function companionScenes(companion: Companion, wrapped: Wrapped, { together, podium }: Met): Scene[] {
  const level = together.filter(({ competitions }) => competitions === companion.competitions)
  const top = companionsTop(together)
  const duel = duelScenes(companion, level, wrapped.person, podium)
  const onPodium = podium ? [podiumScene(podium, companion, wrapped)] : []
  if (level.length === 1) {
    return [...oneCompanion(companion, wrapped, podium), ...top, ...duel, ...onPodium]
  }
  // The duel picks one of them, so it comes while they are still on the reader's mind.
  const others = level.length < together.length ? top : []
  return [...levelCompanions(level, wrapped), ...duel, ...onPodium, ...others]
}

function oneCompanion(
  companion: Companion,
  { person, competitions }: Wrapped,
  podium: SharedPodium | null,
): Scene[] {
  const { name, rounds, competitions: shared } = companion
  const remark = podiumRemark(companion, podium)
  return [
    {
      beats: [
        {
          text:
            shared === competitions.length
              ? 'And one of them was at every single one.'
              : `And one of them just kept showing up. ${shared} of your ${competitions.length} comps.`,
          value: String(shared),
          label: 'comps with the same person',
        },
      ],
    },
    {
      beats: [
        {
          text: `${name}, of course.`,
          ...(rounds < FEWEST_ROUNDS && remark !== null && { note: `You were ${remark}.` }),
          value: String(shared),
          label: `comps with ${name}`,
        },
      ],
      picture: <Pair people={[person, companion]} />,
      snug: true,
    },
  ]
}

/** Several people with as many competitions, none of whom comes before the others. */
function levelCompanions(level: Companion[], { competitions }: Wrapped): Scene[] {
  const shared = level[0].competitions
  // The data ends after five people, so there may be more of them.
  const mayBeMore = level.length >= TOP
  const who = mayBeMore ? 'some' : few(level.length)
  const beat = { value: String(shared), label: 'comps with each of them' }
  return [
    {
      beats: [
        {
          text:
            shared === competitions.length
              ? `And ${who} of them were at every single one.`
              : `And ${who} of them just kept showing up. ${shared} of your ${competitions.length} comps each.`,
          ...beat,
        },
      ],
    },
    {
      beats: [
        {
          text: mayBeMore ? `Like these ${few(level.length)}.` : `These ${who}, of course.`,
          ...beat,
        },
      ],
      picture: <Group people={level} />,
      snug: true,
    },
  ]
}

/** Without knowing which podium it was there is nothing to draw, so it stays a remark. */
function podiumRemark({ podiums }: Companion, podium: SharedPodium | null): string | null {
  return podiums > 0 && podium === null ? `on the podium together ${times(podiums)}` : null
}

/** Who finished ahead in the rounds with the first of those who are level. */
function duelScenes(
  companion: Companion,
  level: Companion[],
  person: Person,
  podium: SharedPodium | null,
): Scene[] {
  const { name, rounds, ahead, behind } = companion
  if (rounds < FEWEST_ROUNDS) return []
  const remark = podiumRemark(companion, podium)
  const facedMost = level.length > 1 && level.slice(1).every((other) => other.rounds < rounds)
  return [
    {
      beats: [
        {
          text: facedMost
            ? `Of those ${few(level.length)}, you faced ${name} the most. ${number(rounds)} rounds. ${standing(companion)}`
            : `You and ${name}: ${number(rounds)} rounds against each other. ${standing(companion)}`,
          ...(remark !== null && { note: `And you were ${remark}.` }),
          value: String(ahead),
          label: `rounds ahead of ${name}`,
        },
      ],
      picture: <Pair people={[person, companion]} score={[ahead, behind]} />,
      snug: true,
    },
  ]
}

function companionsTop(together: Companion[]): Scene[] {
  if (together.length < 2) return []
  const [{ name, competitions }] = together
  return [
    {
      beats: [
        {
          text: `The ${together.length} people you saw the most.`,
          value: String(competitions),
          label: `comps with ${name}`,
        },
      ],
      picture: (
        <TopList
          of="people"
          rows={together.map((other) => ({
            ...other,
            value: String(other.competitions),
            score: other.competitions,
          }))}
        />
      ),
    },
  ]
}

function podiumScene(
  { competition, event, places }: SharedPodium,
  { id, name, podiums }: Companion,
  { person, competitions }: Pick<Wrapped, 'person' | 'competitions'>,
): Scene {
  const where = `${competitions[competition].name}, ${shortEventName(event)}`
  return {
    beats: [
      {
        text: `You and ${name} were on the podium together ${times(podiums)}.`,
        event,
        note: podiums === 1 ? `${where}.` : `The best one: ${where}.`,
        value: String(podiums),
        label: `${noun(podiums, 'podium')} with ${name}`,
      },
    ],
    picture: <Podium top={places} marked={[person.id, id]} />,
  }
}

function standing({ ahead, behind, gender }: Companion): string {
  if (ahead === behind) return 'It’s a tie.'
  return ahead > behind ? 'You’re winning.' : `${subject(gender)}’${gender ? 's' : 're'} winning.`
}

function rivalScenes(
  { id, name, gender, rounds, behind }: Rival,
  person: Person,
  year: number,
): Scene[] {
  return [
    {
      beats: [
        {
          text: `Then there’s ${name}.`,
          value: String(rounds),
          label: `rounds with ${name}`,
        },
      ],
      picture: <Pair people={[person, { id, name }]} />,
      snug: true,
    },
    {
      beats: [
        {
          text: `You two were in ${plural(rounds, 'round')} together.`,
          value: String(rounds),
          label: `rounds with ${name}`,
        },
        {
          text: `${subject(gender)} beat you in ${rounds === behind ? 'all of them' : behind}.`,
          note: consolation(rounds - behind, year),
          value: String(behind),
          label: `rounds lost to ${name}`,
        },
      ],
      picture: <RoundTiles rounds={rounds} lost={behind} />,
      snug: true,
    },
  ]
}

function rivalsTop(rivals: Rival[]): Scene[] {
  if (rivals.length < 2) return []
  const [{ name, behind }] = rivals
  return [
    {
      beats: [
        {
          text: `The ${rivals.length} people who were hardest to beat.`,
          value: String(behind),
          label: `rounds lost to ${name}`,
        },
      ],
      picture: (
        <TopList
          of="people"
          rows={rivals.map((rival) => {
            // Losing 50 of 50 rounds is worse than 20 of 20, so an equal share is no tie.
            const lost = `${rival.behind}/${rival.rounds}`
            return { ...rival, value: lost, score: lost }
          })}
        />
      ),
    },
  ]
}

function consolation(others: number, year: number): string {
  // The year after an earlier one is over too.
  if (others === 0) return year === YEARS[0] ? 'Maybe next year.' : 'Every single one.'
  return others === 1 ? 'But not in the other one.' : `But not in the other ${others}.`
}
