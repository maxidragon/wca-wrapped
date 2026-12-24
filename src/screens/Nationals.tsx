import { CountryShape } from '../map/CountryShape.tsx'
import { Story, type Scene } from '../page/Story.tsx'
import { shortEventName } from '../text/events.ts'
import { number, ordinal } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { thisYear } from '../wrapped/years.ts'
import { EventList } from './EventList.tsx'

const MOST_SHOWN = 6
/** Said of the place among citizens, which a guest in the final does not change. */
const FINISHES = ['National champion.', 'Second in the country.', 'Third in the country.']

/** Podiums at the championship of the person's country. */
export function Nationals({ wrapped }: { wrapped: Wrapped }) {
  const { nationals, competitions, events, year } = wrapped
  if (!nationals) return null
  const { podiums, earlier } = nationals
  const mainFirst = events.map(({ event }) => event)
  const best = [...podiums].sort(
    (a, b) => a.place - b.place || mainFirst.indexOf(a.event) - mainFirst.indexOf(b.event),
  )
  const [{ competition, event, place }] = best
  const stop = competitions[competition]
  const total = earlier + podiums.length
  const scenes: Scene[] = [
    {
      beats: [
        {
          text: `${stop.name}. The ${shortEventName(event)} final.`,
          event,
          // The place would tell how it ended.
          value: String(year),
          label: 'nationals',
        },
        {
          text: FINISHES[place - 1],
          ...(podiums.length === 1 && {
            note:
              earlier === 0
                ? 'Your first nationals podium ever.'
                : `Your ${ordinal(total)} nationals podium.`,
          }),
          value: String(place),
          label: `place at nationals, ${shortEventName(event)}`,
        },
      ],
      picture: <CountryShape iso2={stop.iso2} />,
    },
  ]
  if (podiums.length > 1) {
    const isOneCompetition = podiums.every((podium) => podium.competition === competition)
    scenes.push({
      beats: [
        {
          text: `You got ${podiums.length} nationals podiums ${thisYear(year)}.`,
          note:
            earlier === 0
              ? 'Your first ones ever.'
              : `That makes ${number(total)} in your career.`,
          value: String(podiums.length),
          label: 'nationals podiums',
        },
      ],
      picture: (
        <EventList
          rows={best.slice(0, MOST_SHOWN).map((podium) => ({
            event: podium.event,
            name: shortEventName(podium.event),
            ...(!isOneCompetition && { note: competitions[podium.competition].name }),
            value: ordinal(podium.place),
          }))}
        />
      ),
    })
  }
  return <Story color="green" scenes={scenes} />
}
