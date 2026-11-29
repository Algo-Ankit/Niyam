/*
 * STEM degree check data: loads data/stem-cip.json with a dynamic import (its own chunk, fetched
 * only when the tab opens) and turns its compact rows into search ready entries.
 * Appears in: the Student toolkit "STEM degree check" tab (StemCheck), and preloadStemData() for
 * a hover or focus prefetch.
 *
 * Data contract of stem-cip.json, built from two official files:
 *   - DHS STEM Designated Degree Program List, last updated July 22, 2024 (ice.gov PDF).
 *   - NCES Classification of Instructional Programs, CIP 2020 (CIPCode2020.csv).
 * meta: sources, edition dates and links. families: two digit CIP series to its NCES title.
 * rows: [code, title] for every current six digit CIP 2020 code, plus a third value when the DHS
 * list names the code: 1 for on the list, 2 for on the list but marked "Moved to" (retired) in
 * CIP 2020. The DHS list still names 11 such codes; they are kept exactly as DHS lists them. The
 * four primary series (14, 26, 27, 40) are on the list in full, and every one of their codes is
 * also named one by one in the PDF. Titles come from NCES. A script check matched 532 of the 540
 * DHS rows to the NCES title for the same code; the other 8 are four series headings and four
 * rows that differ only in spacing or wording.
 */

export interface StemMeta {
  stemSource: string
  stemEdition: string
  stemUrl: string
  cipSource: string
  cipEdition: string
  cipUrl: string
  primarySeries: string[]
  stemCount: number
}

export interface CipEntry {
  code: string
  title: string
  family: string
  onStemList: boolean
  retired: boolean
  /** Lower case title words, for prefix matching. */
  words: string[]
  /** Lower case title with single spaces, for substring and starts with matching. */
  plain: string
}

export interface StemData {
  meta: StemMeta
  entries: CipEntry[]
}

type RawRow = [string, string] | [string, string, number]

interface RawData {
  meta: StemMeta
  families: Record<string, string>
  rows: RawRow[]
}

export function plainText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function toEntries(raw: RawData): CipEntry[] {
  return raw.rows.map(([code, title, flag]) => {
    const plain = plainText(title.replace(/\./g, ' '))
    return {
      code,
      title,
      family: raw.families[code.slice(0, 2)] ?? '',
      onStemList: flag === 1 || flag === 2,
      retired: flag === 2,
      words: plain.split(' '),
      plain,
    }
  })
}

let pending: Promise<StemData> | null = null

/** Loads and parses the list once; a failed load is forgotten so a retry fetches again. */
export function loadStemData(): Promise<StemData> {
  if (!pending) {
    pending = import('./data/stem-cip.json')
      .then((mod) => {
        const raw = (mod as { default: unknown }).default as RawData
        return { meta: raw.meta, entries: toEntries(raw) }
      })
      .catch((error: unknown) => {
        pending = null
        throw error
      })
  }
  return pending
}

/** Starts the download early (for example when the tab is hovered); errors surface on open. */
export function preloadStemData(): void {
  loadStemData().catch(() => undefined)
}
