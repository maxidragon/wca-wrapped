import { Crowd } from '../page/Crowd.tsx'
import { Story, type Scene, type StoryBeat } from '../page/Story.tsx'
import { noun, number, plural, times } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { Pair } from './Pair.tsx'
import { RoundTiles } from './RoundTiles.tsx'

type Met = NonNullable<Wrapped['people']>
type Companion = Met['together'][number]
type Rival = NonNullable<Met['hardest']>
type Person = Wrapped['person']

/** Fewer rounds than this say nothing about who is ahead. */
const FEWEST_ROUNDS = 10

export function People({ wrapped }: { wrapped: Wrapped }) {
  const { people, person, competitions } = wrapped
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
  if (companion) scenes.push(...companionScenes(companion, person, competitions.length))
  if (hardest && hardest.id !== companion?.id) scenes.push(...rivalScenes(hardest, person))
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

/** Says how often before it says who. */
function companionScenes(companion: Companion, person: Person, competitions: number): Scene[] {
  const { name, rounds, ahead, behind, podiums } = companion
  const shared = companion.competitions
  const beat = { value: String(shared), label: `comps with ${name}` }
  const people: [Person, Companion] = [person, companion]
  const together = `on the podium together ${times(podiums)}`
  const scenes: Scene[] = [
    {
      beats: [
        {
          text:
            shared === competitions
              ? 'And one of them was at every single one.'
              : `And one of them just kept showing up. ${shared} of your ${competitions} comps.`,
          value: String(shared),
          label: 'comps with the same person',
        },
      ],
    },
    {
      beats: [
        {
          text: `${name}, of course.`,
          ...(rounds < FEWEST_ROUNDS && podiums > 0 && { note: `You were ${together}.` }),
          ...beat,
        },
      ],
      picture: <Pair people={people} />,
      snug: true,
    },
  ]
  if (rounds >= FEWEST_ROUNDS) {
    scenes.push({
      beats: [
        {
          text: `${number(rounds)} rounds against each other. ${standing(companion)}`,
          ...(podiums > 0 && { note: `And you were ${together}.` }),
          value: String(ahead),
          label: `rounds ahead of ${name}`,
        },
      ],
      picture: <Pair people={people} score={[ahead, behind]} />,
      snug: true,
    })
  }
  return scenes
}

function standing({ ahead, behind }: Companion): string {
  if (ahead === behind) return 'It’s a tie.'
  return ahead > behind ? 'You’re winning.' : 'They’re winning.'
}

function rivalScenes({ id, name, rounds, behind }: Rival, person: Person): Scene[] {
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
          text: rounds === behind ? 'They beat you in all of them.' : `They beat you in ${behind}.`,
          note: consolation(rounds - behind),
          value: String(behind),
          label: `rounds lost to ${name}`,
        },
      ],
      picture: <RoundTiles rounds={rounds} lost={behind} />,
      snug: true,
    },
  ]
}

function consolation(others: number): string {
  if (others === 0) return 'Maybe next year.'
  return others === 1 ? 'But not in the other one.' : `But not in the other ${others}.`
}
