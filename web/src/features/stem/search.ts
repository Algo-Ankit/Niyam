/*
 * Pure search over the CIP entries for the STEM degree check (StemCheck uses it on every
 * debounced keystroke). No data leaves the browser.
 * searchCip(entries, query, stemOnly) returns the ranked matches:
 *   - A code query (digits with an optional dot: "11.0701", "110701", "11.07", "11") matches
 *     codes that start with it, in code order.
 *   - A word query matches titles where every word is the start of a title word, or appears
 *     inside the title when it is 4 or more letters ("informatics" finds "Bioinformatics").
 *     Exact titles rank first, then titles that start with the query, then word starts, then
 *     inner matches; shorter titles first within a rank, "..., Other" codes after the rest.
 */
import { plainText, type CipEntry } from './data'

const STOP_WORDS = new Set(['and', 'of', 'the', 'in', 'for', 'a', 'an', 'to', 'with'])

export type QueryKind = 'empty' | 'code' | 'words'

export interface SearchResult {
  kind: QueryKind
  /** The code form of a code query ("110701" becomes "11.0701"), for messages. */
  code: string
  matches: CipEntry[]
}

/** Reads "11.0701", "110701", "11.07" or "11" as a CIP code prefix; null for anything else. */
export function asCodePrefix(query: string): string | null {
  const q = query.trim()
  const dotted = /^(\d{1,2})(?:\.(\d{0,4}))?$/.exec(q)
  if (dotted) {
    const [, series = '', rest] = dotted
    if (rest === undefined) return series
    return `${series.padStart(2, '0')}.${rest}`
  }
  const bare = /^(\d{3,6})$/.exec(q)
  if (bare && bare[1]) return `${bare[1].slice(0, 2)}.${bare[1].slice(2)}`
  return null
}

function rank(entry: CipEntry, phrase: string, tokens: string[]): number {
  let inner = false
  for (const token of tokens) {
    if (entry.words.some((word) => word.startsWith(token))) continue
    if (token.length >= 4 && entry.plain.includes(token)) {
      inner = true
      continue
    }
    return -1
  }
  // Catch all "..., Other" codes sort after the named program at the same rank.
  const other = entry.plain.endsWith(' other') ? 0.5 : 0
  if (entry.plain === phrase) return 0
  if (entry.plain.startsWith(phrase)) return 1 + other
  return (inner ? 3 : 2) + other
}

export function searchCip(entries: CipEntry[], query: string, stemOnly: boolean): SearchResult {
  const pool = stemOnly ? entries.filter((entry) => entry.onStemList) : entries
  const code = asCodePrefix(query)
  if (code !== null) {
    return { kind: 'code', code, matches: pool.filter((entry) => entry.code.startsWith(code)) }
  }

  const phrase = plainText(query.replace(/\./g, ' '))
  const tokens = phrase.split(' ').filter((token) => token && !STOP_WORDS.has(token))
  if (tokens.length === 0) return { kind: 'empty', code: '', matches: [] }

  const scored: { entry: CipEntry; score: number }[] = []
  for (const entry of pool) {
    const score = rank(entry, phrase, tokens)
    if (score >= 0) scored.push({ entry, score })
  }
  scored.sort(
    (a, b) =>
      a.score - b.score ||
      a.entry.title.length - b.entry.title.length ||
      a.entry.code.localeCompare(b.entry.code),
  )
  return { kind: 'words', code: '', matches: scored.map((item) => item.entry) }
}
