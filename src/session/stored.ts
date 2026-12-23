import type * as z from 'zod'

/**
 * What the browser kept for this page, or null when this version of the page cannot read it: it
 * may come from an older one, or be damaged. Whoever asks starts again from nothing.
 */
export function parseStored<Schema extends z.ZodType>(
  schema: Schema,
  stored: string | null,
): z.infer<Schema> | null {
  if (stored === null) return null
  let json: unknown
  try {
    json = JSON.parse(stored)
  } catch {
    return null
  }
  return schema.safeParse(json).data ?? null
}
