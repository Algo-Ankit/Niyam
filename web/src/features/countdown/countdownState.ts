/**
 * Pure countdown logic for the <Countdown> chip (boarding pass and rule cards in Results).
 *
 * Every count runs from the answer's as_of date, never from the viewer's clock, so a recorded
 * answer always reads the same. Inputs are YYYY-MM-DD strings; anything else yields null.
 *
 * Data contract:
 *   countdown(closes, asOf, opens?) -> CountdownState | null
 *   countdownLabel(closes, asOf, opens?) -> string ("" when there is nothing to show)
 *
 * Phases: "opens" (opens is after asOf), "open" (closes is today or later), "closed" (closes
 * is before asOf). Tones reuse the status tone names from lib/format.ts STATUS_INFO:
 *   more than 30 days left: ok, 8 to 30: warn, 7 or fewer: bad, closed: mute, not open yet: info.
 */
import { daysBetween, isIsoDate } from '../../lib/format'

export type CountdownTone = 'ok' | 'info' | 'warn' | 'bad' | 'mute'
export type CountdownPhase = 'opens' | 'open' | 'closed'

export interface CountdownState {
  phase: CountdownPhase
  /** Whole days from asOf to the date being counted to (negative once it has passed). */
  days: number
  /** The date being counted to: opens while not yet open, otherwise closes. */
  target: string
  label: string
  tone: CountdownTone
}

export const CALM_AFTER_DAYS = 30
export const URGENT_WITHIN_DAYS = 7

function plural(n: number): string {
  return `${n} day${n === 1 ? '' : 's'}`
}

function ahead(verb: 'Opens' | 'Closes', days: number): string {
  if (days === 0) return `${verb} today`
  if (days === 1) return `${verb} tomorrow`
  return `${verb} in ${plural(days)}`
}

function behind(days: number): string {
  return days === 1 ? 'Closed yesterday' : `Closed ${plural(days)} ago`
}

export function urgencyTone(daysLeft: number): CountdownTone {
  if (daysLeft < 0) return 'mute'
  if (daysLeft <= URGENT_WITHIN_DAYS) return 'bad'
  if (daysLeft <= CALM_AFTER_DAYS) return 'warn'
  return 'ok'
}

export function countdown(
  closes: string | null | undefined,
  asOf: string,
  opens?: string | null,
): CountdownState | null {
  if (!isIsoDate(asOf)) return null
  const hasCloses = isIsoDate(closes)

  if (isIsoDate(opens)) {
    const untilOpen = daysBetween(asOf, opens)
    const opensFirst = !hasCloses || opens <= closes
    if (untilOpen > 0 && opensFirst) {
      return { phase: 'opens', days: untilOpen, target: opens, label: ahead('Opens', untilOpen), tone: 'info' }
    }
  }

  if (!hasCloses) return null
  const left = daysBetween(asOf, closes)
  if (left < 0) {
    return { phase: 'closed', days: left, target: closes, label: behind(-left), tone: 'mute' }
  }
  return { phase: 'open', days: left, target: closes, label: ahead('Closes', left), tone: urgencyTone(left) }
}

export function countdownLabel(
  closes: string | null | undefined,
  asOf: string,
  opens?: string | null,
): string {
  return countdown(closes, asOf, opens)?.label ?? ''
}
