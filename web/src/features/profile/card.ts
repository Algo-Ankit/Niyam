/**
 * card: converts between the guided passport card's state (topic id plus Values from
 * components/passport/record.ts) and the flat ProfileValues the hook saves.
 * Used by AskForm through the integrator: profileFromCard before save(), cardFromProfile to
 * pre-fill. Pure functions, no storage access.
 *
 * Saved: the topic, every filled date (YYYY-MM-DD), the two yes boxes as "true" or "false",
 * and a four digit fiscal year. Never saved: the free text note, which can hold anything.
 * Restoring checks every value again, so a stale or edited key fills only valid fields.
 */
import { isIsoDate } from '../../lib/format'
import { TOPICS, type CheckKey, type DateKey, type TopicId, type Values } from '../../components/passport/record'
import type { ProfileValues } from './storage'

const DATE_KEYS: readonly DateKey[] = ['programEnd', 'optRec', 'eadStart', 'jobStart', 'jobEnd', 'optEnd', 'stemRec']
const CHECK_KEYS: readonly CheckKey[] = ['stemDegree', 'h1bFiled']
const YEAR = /^\d{4}$/

export interface RestoredCard {
  /** The saved topic, or null when none was saved. */
  topic: TopicId | null
  /** Only the fields that were saved and still valid; spread over EMPTY_VALUES. */
  values: Partial<Values>
}

export function profileFromCard(topic: TopicId, values: Values): ProfileValues {
  const out: ProfileValues = { topic }
  for (const key of DATE_KEYS) if (isIsoDate(values[key])) out[key] = values[key]
  for (const key of CHECK_KEYS) out[key] = values[key] ? 'true' : 'false'
  if (YEAR.test(values.fiscalYear)) out.fiscalYear = values.fiscalYear
  return out
}

export function cardFromProfile(saved: ProfileValues): RestoredCard {
  const topicValue = saved.topic
  const topic = TOPICS.find((t) => t.id === topicValue)?.id ?? null
  const values: Partial<Values> = {}
  for (const key of DATE_KEYS) {
    const value = saved[key]
    if (isIsoDate(value)) values[key] = value
  }
  for (const key of CHECK_KEYS) {
    const value = saved[key]
    if (value === 'true' || value === 'false') values[key] = value === 'true'
  }
  const year = saved.fiscalYear
  if (year !== undefined && YEAR.test(year)) values.fiscalYear = year
  return { topic, values }
}

/** True when the saved values hold at least one date or a ticked box, the things worth forgetting. */
export function hasSavedDates(saved: ProfileValues): boolean {
  return Object.entries(saved).some(([key, value]) => key !== 'topic' && value !== '' && value !== 'false')
}
