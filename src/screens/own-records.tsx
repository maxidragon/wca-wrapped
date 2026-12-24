import { BigValue } from '../page/BigValue.tsx'
import type { Scene } from '../page/Story.tsx'
import { day } from '../text/dates.ts'
import { formatResult, resultName } from '../text/result.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { EventList } from './EventList.tsx'

type OwnRecord = Wrapped['ranks']['own_records'][number]

const MOST_SHOWN = 4

const RECORD_NAMES: Record<OwnRecord['mark'], string> = {
  NR: 'national record',
  AfR: 'African record',
  AsR: 'Asian record',
  ER: 'European record',
  NAR: 'North American record',
  OcR: 'Oceanian record',
  SAR: 'South American record',
  WR: 'world record',
}

/** National records and better ones that the person set, the highest first. */
export function ownRecordScenes({ ranks, competitions }: Wrapped): Scene[] {
  const records = ranks.own_records
  if (records.length === 0) return []
  const standing = lastOfEach(records).sort((a, b) => level(b) - level(a))
  const [{ event, type, value, mark, competition }] = standing
  const result = formatResult(event, type, value)
  const name = resultName(event, type)
  const stop = competitions[competition]
  const scenes: Scene[] = [
    {
      beats: [
        { text: `And that ${result} ${name}?`, event, value: result, label: name },
        {
          text: `That was ${withArticle(RECORD_NAMES[mark])}.`,
          note: `${stop.name}, ${day(stop.start)}.`,
          value: result,
          label: RECORD_NAMES[mark],
        },
      ],
      picture: <BigValue value={result} />,
      snug: true,
    },
  ]
  if (records.length > 1) {
    scenes.push({
      beats: [
        {
          text: `And it wasn’t the only one. That’s ${records.length} records in one year.`,
          value: String(records.length),
          label: 'records',
        },
      ],
      ...(standing.length > 1 && {
        picture: (
          <EventList
            rows={standing.slice(0, MOST_SHOWN).map((record) => ({
              event: record.event,
              name: resultName(record.event, record.type),
              note: RECORD_NAMES[record.mark],
              value: formatResult(record.event, record.type, record.value),
            }))}
          />
        ),
      }),
    })
  }
  return scenes
}

/** A record broken again in the same year is listed once, with the last result. */
function lastOfEach(records: OwnRecord[]): OwnRecord[] {
  return records.filter(
    ({ event, type }, index) =>
      !records.slice(index + 1).some((later) => later.event === event && later.type === type),
  )
}

function level({ mark }: OwnRecord): number {
  if (mark === 'WR') return 2
  return mark === 'NR' ? 0 : 1
}

function withArticle(name: string): string {
  // "European" starts with the sound of "you".
  return /^[AO]/.test(name) ? `an ${name}` : `a ${name}`
}
