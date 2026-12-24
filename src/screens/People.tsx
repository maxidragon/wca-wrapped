import { Crowd } from '../page/Crowd.tsx'
import { Story, type Scene, type StoryBeat } from '../page/Story.tsx'
import { TopList } from '../page/TopList.tsx'
import { shortEventName } from '../text/events.ts'
import { noun, number, plural, times } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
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
  if (companion) {
    scenes.push(...companionScenes(companion, wrapped, people))
  }
  if (hardest && hardest.id !== companion?.id) {
    scenes.push(...rivalScenes(hardest, person), ...rivalsTop(people.rivals))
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
function companionScenes(
  companion: Companion,
  { person, competitions }: Wrapped,
  { together, podium }: Met,
): Scene[] {
  const { name, rounds, ahead, behind, podiums } = companion
  const shared = companion.competitions
  const onPodium = `on the podium together ${times(podiums)}`
  // Without knowing which podium it was there is nothing to draw, so it stays a remark.
  const remark = podiums > 0 && podium === null
  const scenes: Scene[] = [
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
          ...(rounds < FEWEST_ROUNDS && remark && { note: `You were ${onPodium}.` }),
          value: String(shared),
          label: `comps with ${name}`,
        },
      ],
      picture: <Pair people={[person, companion]} />,
      snug: true,
    },
    ...companionsTop(together),
  ]
  if (rounds >= FEWEST_ROUNDS) {
    scenes.push({
      beats: [
        {
          text: `You and ${name}: ${number(rounds)} rounds against each other. ${standing(companion)}`,
          ...(remark && { note: `And you were ${onPodium}.` }),
          value: String(ahead),
          label: `rounds ahead of ${name}`,
        },
      ],
      picture: <Pair people={[person, companion]} score={[ahead, behind]} />,
      snug: true,
    })
  }
  if (podium) scenes.push(podiumScene(podium, companion, { person, competitions }))
  return scenes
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
        text: `You were on the podium together ${times(podiums)}.`,
        event,
        note: podiums === 1 ? `${where}.` : `The best one: ${where}.`,
        value: String(podiums),
        label: `${noun(podiums, 'podium')} with ${name}`,
      },
    ],
    picture: <Podium top={places} marked={[person.id, id]} />,
  }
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

function consolation(others: number): string {
  if (others === 0) return 'Maybe next year.'
  return others === 1 ? 'But not in the other one.' : `But not in the other ${others}.`
}
