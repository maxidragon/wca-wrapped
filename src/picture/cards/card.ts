import type { Land } from '../../map/land.ts'
import type { FaceColor } from '../../page/Face.tsx'
import type { Wrapped } from '../../wrapped/format.ts'
import type { Context } from '../paint.ts'

export interface Card {
  /** On the button that chooses it. */
  name: string
  /** Whether the year has something to show on it. */
  fits: (wrapped: Wrapped) => boolean
  draw: (context: Context, wrapped: Wrapped, look: { color: FaceColor; land: Land[] }) => void
}
