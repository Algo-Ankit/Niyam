/**
 * Pure helpers for the regulation freshness check: the eCFR versioner URL for 8 CFR 214.2, the
 * parser that reads the latest amendment date out of its response, the comparison against
 * Niyam's corpus snapshot, and a 12 hour sessionStorage cache.
 * Used by useLatestAmendment and RegulationFreshness; no React here.
 * Data contract: the versioner returns { content_versions: [{ amendment_date: "YYYY-MM-DD",
 * identifier: "214.2", substantive: boolean, removed: boolean, ... }], meta: {...} }.
 */
import { isIsoDate } from '../../lib/format'

/** Public eCFR versioner endpoint (no key, CORS allows any origin, GET only). */
export const VERSIONS_URL =
  'https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=214&section=214.2'

/** The paragraph Niyam reads, on the official eCFR site. */
export const SECTION_URL =
  'https://www.ecfr.gov/current/title-8/chapter-I/subchapter-B/part-214/section-214.2#p-214.2(f)'

export const CACHE_KEY = 'niyam:freshness:214.2'
export const CACHE_TTL_MS = 12 * 60 * 60 * 1000

export type Freshness = 'current' | 'behind' | 'unknown'

interface VersionEntry {
  amendment_date?: unknown
  identifier?: unknown
  substantive?: unknown
  removed?: unknown
}

/**
 * The newest amendment date of section 214.2, or null when the response has none. Editorial
 * (non substantive) versions are skipped when any substantive one exists, since they do not
 * change the rule text a student relies on.
 */
export function latestAmendment(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null) return null
  const list = (payload as { content_versions?: unknown }).content_versions
  if (!Array.isArray(list)) return null
  const entries = (list as VersionEntry[]).filter(
    (v) => v && v.identifier === '214.2' && v.removed !== true && isIsoDate(v.amendment_date),
  )
  const substantive = entries.filter((v) => v.substantive === true)
  const pool = substantive.length > 0 ? substantive : entries
  let latest: string | null = null
  for (const v of pool) {
    const date = v.amendment_date as string
    if (latest === null || date > latest) latest = date
  }
  return latest
}

/** ISO dates compare correctly as strings. A snapshot on or after the amendment is current. */
export function compareFreshness(snapshot: string | null, latest: string): Freshness {
  if (!isIsoDate(snapshot)) return 'unknown'
  return snapshot >= latest ? 'current' : 'behind'
}

// NOTE: sessionStorage can be missing or throw (private mode, blocked storage); both reads and
// writes fail quietly so the check still runs, just uncached.
export function readCache(now: number): string | null {
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { date?: unknown; at?: unknown }
    if (!isIsoDate(parsed.date) || typeof parsed.at !== 'number') return null
    if (now - parsed.at > CACHE_TTL_MS || parsed.at > now) return null
    return parsed.date
  } catch {
    return null
  }
}

export function writeCache(date: string, now: number): void {
  try {
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify({ date, at: now }))
  } catch {
    // Storage is a convenience here; without it the next visit simply asks eCFR again.
  }
}
