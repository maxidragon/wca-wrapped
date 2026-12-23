import * as z from 'zod'

export const WCA_API = 'https://www.worldcubeassociation.org/api/v0'

const Avatar = z.object({ thumb_url: z.string(), is_default: z.boolean() })

const PersonResponse = z.object({ person: z.object({ avatar: Avatar }) })

/** The photo of a person, or null when they have none. */
export async function fetchPhoto(id: string): Promise<string | null> {
  const response = await fetch(`${WCA_API}/persons/${id}`)
  if (!response.ok) throw new Error(`The WCA answered ${response.status} for a person.`)
  const { avatar } = PersonResponse.parse(await response.json()).person
  return avatar.is_default ? null : avatar.thumb_url
}
