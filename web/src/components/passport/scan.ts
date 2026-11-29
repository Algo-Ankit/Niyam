/**
 * scan: the hero card's scan state, shared from App to the hero AskForm through context so the
 * AskForm props contract stays exactly as it was. Story beat: 1 (Hook), the in place scan.
 *
 * Data contract (HeroScan):
 * - state: 'idle' (editable card), 'scanning' (the first question is running), 'checked' (its
 *   reply arrived; a conversation exists), 'failed' (it stopped with an error).
 * - times: the real per stage timings from the server events for that question.
 * - startedAt: performance.now() when it started, while scanning; otherwise null.
 * - showStages: false for a reply or refusal where the six stage row would be empty or
 *   misleading (D72, D74), so the card leaves the stamps out.
 * - asOf: the date the question was asked on (YYYY-MM-DD), or null before the first ask.
 */
import { createContext, useContext } from 'react'

import type { StageTimes } from '../../lib/types'

export type ScanState = 'idle' | 'scanning' | 'checked' | 'failed'

export interface HeroScan {
  state: ScanState
  times: StageTimes
  startedAt: number | null
  showStages: boolean
  asOf: string | null
}

export const IDLE_SCAN: HeroScan = { state: 'idle', times: {}, startedAt: null, showStages: false, asOf: null }

export const HeroScanContext = createContext<HeroScan>(IDLE_SCAN)

export function useHeroScan(): HeroScan {
  return useContext(HeroScanContext)
}
