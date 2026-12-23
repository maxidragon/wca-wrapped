import { useSyncExternalStore } from 'react'

/** One stop on the page: what the timer shows while the reader is there. */
export interface Beat {
  /** Digits, dots and colons, or a DNF as "dnF": a timer has only seven segments. */
  value: string
  label: string
}

/** How far down the window a part has to come up to be the one that is being read. */
const READING_LINE = 0.45

/** Marks an element as a stop. The timer finds the stops in the page, in the order they are in. */
export function beatAttributes({ value, label }: Beat): Record<`data-${string}`, string> {
  return { 'data-beat': value, 'data-label': label }
}

export function beatElements(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[data-beat]')]
}

export interface CurrentBeat extends Beat {
  index: number
  count: number
  /** Background of the part, which the browser's own bars take over. */
  color: string
}

/** The stop the reader is at, or null on a page without any. */
export function useCurrentBeat(): CurrentBeat | null {
  return JSON.parse(useSyncExternalStore(subscribe, snapshot))
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('scroll', onChange, { passive: true })
  window.addEventListener('resize', onChange)
  return () => {
    window.removeEventListener('scroll', onChange)
    window.removeEventListener('resize', onChange)
  }
}

/** Text, because React compares snapshots by identity and a new object would never settle. */
function snapshot(): string {
  const elements = beatElements()
  const line = window.innerHeight * READING_LINE
  const reached = elements.findLastIndex((element) => element.getBoundingClientRect().top < line)
  const index = Math.max(0, reached)
  const element = elements.at(index)
  if (!element) return 'null'
  const beat: CurrentBeat = {
    value: element.dataset.beat ?? '',
    label: element.dataset.label ?? '',
    index,
    count: elements.length,
    color: getComputedStyle(element).backgroundColor,
  }
  return JSON.stringify(beat)
}
