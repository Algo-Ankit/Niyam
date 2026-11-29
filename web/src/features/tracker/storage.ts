/**
 * Browser-only persistence for the unemployment tracker inputs (Student toolkit, tab
 * "Unemployment days"). Stored under localStorage key "niyam.tracker.v1"; nothing leaves the
 * browser. Every read and write is guarded, so a private window or blocked storage just means
 * the tracker starts empty. Data contract: a TrackerInput (see count.ts), validated on load.
 */
import type { JobPeriod, TrackerInput } from './count'

export const STORAGE_KEY = 'niyam.tracker.v1'
export const MAX_JOBS = 12

export const EMPTY_INPUT: TrackerInput = { optStart: '', optEnd: '', stem: false, jobs: [] }

let nextId = 0
export function newJob(): JobPeriod {
  nextId += 1
  return { id: `job-${Date.now().toString(36)}-${nextId}`, start: '', end: '', related: true, fullTime: true }
}

const str = (value: unknown): string => (typeof value === 'string' ? value.slice(0, 10) : '')
const bool = (value: unknown, fallback: boolean): boolean => (typeof value === 'boolean' ? value : fallback)

function readJob(value: unknown): JobPeriod | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  return { ...newJob(), start: str(raw.start), end: str(raw.end), related: bool(raw.related, true), fullTime: bool(raw.fullTime, true) }
}

export function loadInput(): TrackerInput {
  try {
    const text = window.localStorage.getItem(STORAGE_KEY)
    if (!text) return EMPTY_INPUT
    const raw = JSON.parse(text) as Record<string, unknown>
    const jobs = Array.isArray(raw.jobs) ? raw.jobs.map(readJob).filter((job): job is JobPeriod => job !== null) : []
    return { optStart: str(raw.optStart), optEnd: str(raw.optEnd), stem: bool(raw.stem, false), jobs: jobs.slice(0, MAX_JOBS) }
  } catch {
    return EMPTY_INPUT
  }
}

export function saveInput(input: TrackerInput): void {
  try {
    const jobs = input.jobs.map(({ start, end, related, fullTime }) => ({ start, end, related, fullTime }))
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...input, jobs }))
  } catch {
    // Storage blocked or full: the tracker still works for this visit.
  }
}

export function clearInput(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nothing stored or storage blocked; the in-memory reset is enough.
  }
}

export function isEmpty(input: TrackerInput): boolean {
  return !input.optStart && !input.optEnd && !input.stem && input.jobs.length === 0
}
