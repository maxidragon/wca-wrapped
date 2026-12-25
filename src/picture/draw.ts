import type { Land } from '../map/land.ts'
import type { FaceColor } from '../page/Face.tsx'
import type { Wrapped } from '../wrapped/format.ts'
import { bestCard } from './cards/best.ts'
import type { Card } from './cards/card.ts'
import { mapCard } from './cards/map.ts'
import { peopleCard } from './cards/people.ts'
import { podiumsCard } from './cards/podiums.ts'
import { recordsCard } from './cards/records.ts'
import { yearCard } from './cards/year.ts'
import { BLACK, drawFooter, PICTURE, type Context } from './paint.ts'

/** Every picture there can be of a year, in the order they are offered. */
const CARDS = {
  year: yearCard,
  best: bestCard,
  map: mapCard,
  records: recordsCard,
  podiums: podiumsCard,
  people: peopleCard,
}

export type CardId = keyof typeof CARDS

/** The pictures that this year has something to show on. */
export function cardsOf(wrapped: Wrapped): { id: CardId; name: string }[] {
  return Object.entries<Card>(CARDS)
    .filter(([, card]) => card.fits(wrapped))
    .map(([id, { name }]) => ({ id: id as CardId, name }))
}

interface Choice {
  card: CardId
  color: FaceColor
  /** Empty until the outlines of the map are loaded. */
  land: Land[]
}

/** One picture of the year, in the fallback font until the page's own is loaded. */
export function drawPicture(context: Context, wrapped: Wrapped, { card, color, land }: Choice): void {
  context.fillStyle = BLACK
  context.fillRect(0, 0, PICTURE.width, PICTURE.height)
  context.textAlign = 'left'
  CARDS[card].draw(context, wrapped, { color, land })
  drawFooter(context, wrapped.person.id)
}
