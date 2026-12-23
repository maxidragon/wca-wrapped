import { createContext, use } from 'react'

/** Which sentence of an intro is on the stage, or -1 before the first. */
export const StageStep = createContext(-1)

export function useStageStep(): number {
  return use(StageStep)
}
