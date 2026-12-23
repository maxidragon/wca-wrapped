import type { PuzzleID } from 'cubing/twisty'
import { useEffect, useRef, useState } from 'react'

/** A scrambled puzzle drawn flat by cubing.js, which loads only on a page that needs it. */
export function TwistyView({ puzzle, scramble }: { puzzle: PuzzleID; scramble: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let player: HTMLElement | null = null
    let current = true
    const show = async () => {
      const { TwistyPlayer } = await import('cubing/twisty')
      if (!current) return
      player = new TwistyPlayer({
        puzzle,
        experimentalSetupAlg: scramble,
        visualization: '2D',
        hintFacelets: 'none',
        controlPanel: 'none',
        background: 'none',
      })
      ref.current?.append(player)
    }
    // The scramble is written out below, so the page says the same without the drawing.
    show().catch((error: unknown) => {
      console.error(error)
      if (current) setFailed(true)
    })
    return () => {
      current = false
      player?.remove()
    }
  }, [puzzle, scramble])

  if (failed) return null
  return <div ref={ref} className="twisty-scene" role="img" aria-label="The scrambled puzzle." />
}
