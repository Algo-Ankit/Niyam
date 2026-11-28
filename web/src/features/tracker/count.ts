/**
 * Unemployment day counting for the tracker (Student toolkit, tab "Unemployment days").
 * Pure functions, no React. It mirrors the backend rule `_unemployment` and
 * `_days_without_a_job` in src/niyam/rules/opt.py, with the conventions of D44 and D52:
 * - counting starts on the OPT EAD start date and runs, inclusive, to today or to the end of
 *   the authorized period, whichever is earlier;
 * - on STEM OPT the limit is 150 days and the period ends the day before the same date 24
 *   months after the initial OPT end date; otherwise the limit is 90 and the period ends on the
 *   OPT end date (if given);
 * - a job counts as employment only if it is related to the major, and during STEM OPT (from
 *   the day after the initial OPT end date) only if it is at least 20 hours a week;
 * - a job without an end date runs to today.
 * Data contract: dates are ISO YYYY-MM-DD strings; an empty string means "not given".
 */

export interface JobPeriod {
  id: string
  start: string
  end: string
  related: boolean
  /** At least 20 hours a week. Only checked during STEM OPT. */
  fullTime: boolean
}

export interface TrackerInput {
  optStart: string
  optEnd: string
  stem: boolean
  jobs: JobPeriod[]
}

export interface TrackerCount {
  used: number
  limit: number
  left: number
  over: number
  firstDay: string
  lastDay: string
  /** First day of the STEM period, when the 20 hour check applies. */
  stemStart: string | null
}

export type TrackerResult =
  | { kind: 'missing' }
  | { kind: 'inverted' }
  | { kind: 'count'; count: TrackerCount }

const DAY_MS = 86_400_000
const ISO = /^\d{4}-\d{2}-\d{2}$/
export const OPT_LIMIT = 90
export const STEM_LIMIT = 150

export function isDate(value: string): boolean {
  return ISO.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
}

/** Whole days since 1970-01-01 (UTC), so dates compare and step as integers. */
function dayNumber(iso: string): number {
  return Math.round(Date.parse(`${iso}T00:00:00Z`) / DAY_MS)
}

function isoOf(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10)
}

/** Same day of the month, `months` later, clamped to a shorter month (dates.add_months). */
function addMonths(day: number, months: number): number {
  const d = new Date(day * DAY_MS)
  const index = d.getUTCMonth() + months
  const year = d.getUTCFullYear() + Math.floor(index / 12)
  const month = ((index % 12) + 12) % 12
  const lastOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return Math.round(Date.UTC(year, month, Math.min(d.getUTCDate(), lastOfMonth)) / DAY_MS)
}

export function countUnemployment(input: TrackerInput, asOf: string): TrackerResult {
  if (!isDate(input.optStart) || !isDate(asOf)) return { kind: 'missing' }
  const first = dayNumber(input.optStart)
  const today = dayNumber(asOf)
  const optEnd = isDate(input.optEnd) ? dayNumber(input.optEnd) : null
  if (optEnd !== null && optEnd < first) return { kind: 'inverted' }

  const limit = input.stem ? STEM_LIMIT : OPT_LIMIT
  const stemStart = input.stem && optEnd !== null ? optEnd + 1 : null
  const authorizedEnd = stemStart !== null ? addMonths(stemStart, 24) - 1 : optEnd
  const last = authorizedEnd !== null ? Math.min(today, authorizedEnd) : today

  const employed = new Set<number>()
  for (const job of input.jobs) {
    if (!isDate(job.start) || !job.related) continue
    const partTime = !job.fullTime
    const jobEnd = isDate(job.end) ? dayNumber(job.end) : today
    const to = Math.min(jobEnd, last)
    for (let day = Math.max(dayNumber(job.start), first); day <= to; day += 1) {
      if (!(partTime && stemStart !== null && day >= stemStart)) employed.add(day)
    }
  }

  const used = Math.max(last - first + 1, 0) - employed.size
  return {
    kind: 'count',
    count: {
      used,
      limit,
      left: Math.max(limit - used, 0),
      over: Math.max(used - limit, 0),
      firstDay: input.optStart,
      lastDay: isoOf(last),
      stemStart: stemStart !== null ? isoOf(stemStart) : null,
    },
  }
}

/** Tone for the counter: a UI threshold only (the last fifth of the limit), not a rule. */
export function countTone(count: TrackerCount): 'ok' | 'warn' | 'bad' {
  if (count.used > count.limit) return 'bad'
  return count.left <= Math.ceil(count.limit / 5) ? 'warn' : 'ok'
}

/** True when a job row has an end date earlier than its start date. */
export function jobInverted(job: JobPeriod): boolean {
  return isDate(job.start) && isDate(job.end) && job.end < job.start
}
