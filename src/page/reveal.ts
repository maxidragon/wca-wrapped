import { useEffect, useRef, useState, type RefObject } from 'react'
import { prefersStillness } from './motion.ts'

/**
 * For what comes up when the reader gets to it: a ref for its element, and the class
 * that holds it back until then.
 */
export function useReveal<T extends Element>(): [RefObject<T | null>, 'unseen' | ''] {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(prefersStillness)

  useEffect(() => {
    const element = ref.current
    if (seen || !element) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setSeen(true)
      },
      // The timer covers this much of the bottom of the window. A larger margin would keep back what
      // stands right above the timer.
      { rootMargin: '0px 0px -110px 0px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [seen])

  return [ref, seen ? '' : 'unseen']
}
