import { useEffect, useState } from 'react'
import { fetchPhoto } from '../wca/api.ts'
import { Avatar } from './Avatar.tsx'

/** One request for each person, however many times the page shows them. */
const photos = new Map<string, Promise<string | null>>()

/** The WCA profile photo of a person, or their initials until it is there or when it is not. */
export function PersonPhoto({ id, name }: { id: string; name: string }) {
  const [photo, setPhoto] = useState<string | null>(null)

  useEffect(() => {
    let current = true
    loadPhoto(id).then((url) => {
      if (current) setPhoto(url)
    })
    return () => {
      current = false
    }
  }, [id])

  return <Avatar key={photo} name={name} photo={photo} />
}

function loadPhoto(id: string): Promise<string | null> {
  const known = photos.get(id)
  if (known) return known
  // The page is whole without the photo: the initials stay in its place.
  const photo = fetchPhoto(id).catch(() => {
    // Not the answer that there is no photo, so the next one to need it asks again.
    photos.delete(id)
    return null
  })
  photos.set(id, photo)
  return photo
}
