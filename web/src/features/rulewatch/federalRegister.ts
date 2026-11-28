/**
 * Federal Register client for Rule watch: the newest Department of Homeland Security documents
 * that touch 8 CFR part 214 and mention "practical training" (the F-1 OPT and STEM OPT rules).
 * Used by useRuleWatch, which feeds RuleWatchBanner and RuleWatchPanel.
 *
 * Data contract: fetchRuleDocs(signal) resolves to RuleDoc[] (newest first, at most five) or
 * rejects on a network, CORS, timeout or shape error. The request is a fixed public query and
 * never carries student data. Results are cached in sessionStorage for six hours.
 *
 * NOTE: the API sends Access-Control-Allow-Origin: * (checked 2026-11-29), so the browser calls
 * it directly. The public search page answers scripted clients with a bot check, which is why
 * SEARCH_URL is only ever a link for people, never fetched.
 */

export interface RuleDoc {
  documentNumber: string
  title: string
  /** As the Federal Register names it: "Rule", "Proposed Rule", "Notice", ... */
  type: string
  /** YYYY-MM-DD */
  publicationDate: string
  url: string
  /** YYYY-MM-DD, proposed rules only; null when the document gives none. */
  commentsCloseOn: string | null
  /** YYYY-MM-DD, rules only; null when the document gives none. */
  effectiveOn: string | null
}

const BASE = 'https://www.federalregister.gov'

const QUERY = [
  'conditions[agencies][]=homeland-security-department',
  'conditions[cfr][title]=8',
  'conditions[cfr][part]=214',
  'conditions[term]=%22practical+training%22',
  'order=newest',
]

const FIELDS = [
  'document_number',
  'title',
  'type',
  'publication_date',
  'html_url',
  'comments_close_on',
  'effective_on',
]

export const LIST_SIZE = 5

const API_URL = `${BASE}/api/v1/documents.json?per_page=${LIST_SIZE}&${QUERY.join('&')}&${FIELDS.map((f) => `fields[]=${f}`).join('&')}`

/** The same search on federalregister.gov, for people to open. */
export const SEARCH_URL = `${BASE}/documents/search?${QUERY.join('&')}`

const TIMEOUT_MS = 8000
const CACHE_KEY = 'niyam.rulewatch.v1'
const CACHE_TTL_MS = 6 * 60 * 60 * 1000
const ISO = /^\d{4}-\d{2}-\d{2}$/

interface CacheEntry {
  savedAt: number
  docs: RuleDoc[]
}

export function readCache(now = Date.now()): RuleDoc[] | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const entry = JSON.parse(raw) as CacheEntry
    if (typeof entry.savedAt !== 'number' || now - entry.savedAt > CACHE_TTL_MS) return null
    return Array.isArray(entry.docs) ? entry.docs : null
  } catch {
    return null
  }
}

function writeCache(docs: RuleDoc[]): void {
  try {
    const entry: CacheEntry = { savedAt: Date.now(), docs }
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(entry))
  } catch {
    // Storage can be full or blocked (private mode); the feature still works uncached.
  }
}

function isoOrNull(value: unknown): string | null {
  return typeof value === 'string' && ISO.test(value) ? value : null
}

/** Keeps only well formed rows whose link stays on federalregister.gov. */
export function parseDocs(json: unknown): RuleDoc[] {
  const results = (json as { results?: unknown } | null)?.results
  if (!Array.isArray(results)) throw new Error('Unexpected Federal Register response')
  const docs: RuleDoc[] = []
  for (const row of results as Record<string, unknown>[]) {
    const { document_number, title, type, publication_date, html_url } = row
    const date = isoOrNull(publication_date)
    if (
      typeof document_number !== 'string' ||
      typeof title !== 'string' ||
      typeof type !== 'string' ||
      typeof html_url !== 'string' ||
      !html_url.startsWith(`${BASE}/`) ||
      !date
    ) {
      continue
    }
    docs.push({
      documentNumber: document_number,
      title: title.trim(),
      type,
      publicationDate: date,
      url: html_url,
      commentsCloseOn: isoOrNull(row.comments_close_on),
      effectiveOn: isoOrNull(row.effective_on),
    })
  }
  return docs.slice(0, LIST_SIZE)
}

/** One network request with a timeout; `signal` aborts it when every caller has gone. */
async function request(signal: AbortSignal): Promise<RuleDoc[]> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS)
  const response = await fetch(API_URL, {
    signal: AbortSignal.any([signal, timeout]),
    headers: { Accept: 'application/json' },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  })
  if (!response.ok) throw new Error(`Federal Register answered ${response.status}`)
  const docs = parseDocs(await response.json())
  writeCache(docs)
  return docs
}

/*
 * The banner and the panel can mount at the same moment, so they share one request. Each caller
 * holds a share; the request is aborted only when the last caller lets go before it finishes.
 */
let inflight: { promise: Promise<RuleDoc[]>; controller: AbortController; users: number } | null = null

export function fetchRuleDocs(): { promise: Promise<RuleDoc[]>; release: () => void } {
  const cached = readCache()
  if (cached) return { promise: Promise.resolve(cached), release: () => {} }

  if (!inflight) {
    const controller = new AbortController()
    const entry = { controller, users: 0, promise: request(controller.signal) }
    entry.promise.then(
      () => {
        if (inflight === entry) inflight = null
      },
      () => {
        if (inflight === entry) inflight = null
      },
    )
    inflight = entry
  }
  const entry = inflight
  entry.users += 1
  let released = false
  return {
    promise: entry.promise,
    release: () => {
      if (released) return
      released = true
      entry.users -= 1
      if (entry.users === 0 && inflight === entry) {
        inflight = null
        entry.controller.abort()
      }
    },
  }
}
