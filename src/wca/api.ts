import * as z from 'zod'

export const WCA_API = 'https://www.worldcubeassociation.org/api/v0'

const Avatar = z.object({ thumb_url: z.string(), is_default: z.boolean() })

const SearchResponse = z.object({
  result: z.array(
    z.object({
      wca_id: z.string().nullable(),
      name: z.string(),
      country_iso2: z.string(),
      avatar: Avatar,
    }),
  ),
})

export interface FoundPerson {
  id: string
  name: string
  iso2: string
  /** Null when the person has no photo. */
  photo: string | null
}

/** The WCA never answers with more people than this, and does not say that there are more. */
export const MOST_FOUND = 20

/** People with a WCA ID whose name matches, whether or not they have a WCA account. */
export async function searchPeople(name: string): Promise<FoundPerson[]> {
  const query = new URLSearchParams({ q: name, persons_table: 'true' })
  const response = await fetch(`${WCA_API}/search/users?${query}`)
  if (!response.ok) throw new Error(`The WCA search answered ${response.status}.`)
  return SearchResponse.parse(await response.json()).result.flatMap((person) =>
    person.wca_id === null
      ? []
      : {
          id: person.wca_id,
          name: person.name,
          iso2: person.country_iso2,
          photo: person.avatar.is_default ? null : person.avatar.thumb_url,
        },
  )
}

const PersonResponse = z.object({ person: z.object({ avatar: Avatar }) })

/** The photo of a person, or null when they have none. */
export async function fetchPhoto(id: string): Promise<string | null> {
  const response = await fetch(`${WCA_API}/persons/${id}`)
  if (!response.ok) throw new Error(`The WCA answered ${response.status} for a person.`)
  const { avatar } = PersonResponse.parse(await response.json()).person
  return avatar.is_default ? null : avatar.thumb_url
}
