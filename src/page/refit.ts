import { useLayoutEffect, type RefObject } from 'react'

export const MEASURED_AT = 100
const FONT = `850 ${MEASURED_AT}px "Archivo Variable"`

/**
 * Runs `fit` for an element now, when the box around it changes and when the font for `text` is
 * there: a size measured with the fallback font is wrong for this one.
 */
export function useRefit<T extends HTMLElement>(
  ref: RefObject<T | null>,
  text: string,
  fit: (element: T, box: HTMLElement) => void,
): void {
  useLayoutEffect(() => {
    const element = ref.current
    const box = element?.parentElement
    if (!element || !box) return

    let current = true
    const refit = () => {
      if (current) fit(element, box)
    }
    const observer = new ResizeObserver(refit)
    observer.observe(box)
    refit()
    document.fonts.load(FONT, text).then(refit, () => {
      // Without the font, the size measured with the fallback is the right one.
    })
    return () => {
      current = false
      observer.disconnect()
    }
  }, [ref, text, fit])
}
