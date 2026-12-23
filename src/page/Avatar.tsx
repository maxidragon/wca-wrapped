import { useState } from 'react'
import { latinName } from '../text/words.ts'
import './avatar.css'

/** A photo, or initials when there is none or it does not load. The name stands next to it. */
export function Avatar({ name, photo }: { name: string; photo: string | null }) {
  const [broken, setBroken] = useState(false)
  if (photo === null || broken) {
    return (
      <span className="avatar" aria-hidden="true">
        {initials(name)}
      </span>
    )
  }
  return <img className="avatar" src={photo} alt="" loading="lazy" onError={() => setBroken(true)} />
}

function initials(name: string): string {
  const words = latinName(name).split(/\s+/)
  return `${words[0].charAt(0)}${words.length > 1 ? words[words.length - 1].charAt(0) : ''}`
}
