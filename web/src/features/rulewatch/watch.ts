/**
 * Pure helpers for Rule watch: which document the banner shows, plain labels for document types,
 * the one line of dates under each row, and the remembered dismissal. Used by RuleWatchBanner and
 * RuleWatchPanel. Every date shown comes straight from the Federal Register record; nothing here
 * computes or guesses a legal date.
 */
import { daysBetween, formatDate } from '../../lib/format'
import type { RuleDoc } from './federalRegister'

/** A Rule or Proposed Rule published this many days ago or less counts as recent. */
export const RECENT_DAYS = 120

const CHANGE_TYPES = new Set(['Rule', 'Proposed Rule'])

export function isRecentChange(doc: RuleDoc, today: string): boolean {
  if (!CHANGE_TYPES.has(doc.type)) return false
  const age = daysBetween(doc.publicationDate, today)
  return age >= 0 && age <= RECENT_DAYS
}

/** The newest recent Rule or Proposed Rule the student has not dismissed, or null. */
export function bannerDoc(docs: RuleDoc[], today: string, dismissed: string | null): RuleDoc | null {
  const doc = docs.find((d) => isRecentChange(d, today))
  return doc && doc.documentNumber !== dismissed ? doc : null
}

export type TypeTone = 'rule' | 'proposed' | 'other'

/** `short` is a prefix of `label` that tight spaces show, keeping the rest for screen readers. */
export function typeInfo(type: string): { label: string; short: string; tone: TypeTone } {
  if (type === 'Rule') return { label: 'Rule', short: 'Rule', tone: 'rule' }
  if (type === 'Proposed Rule') return { label: 'Proposed rule', short: 'Proposed', tone: 'proposed' }
  return { label: type, short: type, tone: 'other' }
}

/** "Comments open until Dec 8, 2026", "Effective Jan 1, 2027", or null when there is no date. */
export function detailLine(doc: RuleDoc, today: string): string | null {
  if (doc.type === 'Proposed Rule' && doc.commentsCloseOn) {
    const open = daysBetween(today, doc.commentsCloseOn) >= 0
    return `${open ? 'Comments open until' : 'Comments closed'} ${formatDate(doc.commentsCloseOn)}`
  }
  if (doc.type === 'Rule' && doc.effectiveOn) return `Effective ${formatDate(doc.effectiveOn)}`
  return null
}

const DISMISS_KEY = 'niyam.rulewatch.dismissed'

/** The document number of the last banner the student closed; a newer document shows again. */
export function readDismissed(): string | null {
  try {
    return localStorage.getItem(DISMISS_KEY)
  } catch {
    return null
  }
}

export function writeDismissed(documentNumber: string): void {
  try {
    localStorage.setItem(DISMISS_KEY, documentNumber)
  } catch {
    // Blocked storage only means the banner may return on the next visit.
  }
}
