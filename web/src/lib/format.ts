import type { Stage, Status } from './types'

/**
 * What each stage owner is called on screen. The product name for the model-backed stages is
 * "Niyam Intelligence"; the internal key stays 'AI' so class names like who-ai keep working.
 */
export const OWNER_LABEL: Record<'AI' | 'Code' | 'Search', string> = {
  AI: 'Niyam Intelligence',
  Code: 'Code',
  Search: 'Search',
}

export const STAGE_INFO: Record<Stage, { label: string; who: 'AI' | 'Code' | 'Search'; note: string }> = {
  extract: { label: 'Read', who: 'AI', note: 'Pulls your dates and facts out of your words' },
  rules: { label: 'Compute', who: 'Code', note: 'Plain code works out every date and day count' },
  retrieve: { label: 'Search', who: 'Search', note: 'Finds matching paragraphs of 8 CFR 214.2(f)' },
  rerank: { label: 'Rank', who: 'AI', note: 'Picks the paragraphs that really answer you' },
  explain: { label: 'Explain', who: 'AI', note: 'Writes a plain answer from those paragraphs only' },
  verify: { label: 'Check', who: 'Code', note: 'Hides the answer if it invents a date or source' },
}

export const STATUS_INFO: Record<Status, { label: string; tone: 'ok' | 'info' | 'warn' | 'bad' | 'mute' }> = {
  open: { label: 'Open now', tone: 'ok' },
  within_limit: { label: 'Within limit', tone: 'ok' },
  upcoming: { label: 'Upcoming', tone: 'info' },
  not_yet_open: { label: 'Not open yet', tone: 'info' },
  over_limit: { label: 'Over limit', tone: 'bad' },
  closed: { label: 'Closed', tone: 'bad' },
  passed: { label: 'Passed', tone: 'mute' },
  ended: { label: 'Ended', tone: 'mute' },
  not_applicable: { label: 'Does not apply', tone: 'mute' },
}

const RULE_TITLES: Record<string, string> = {
  opt_filing_window: 'OPT filing window',
  opt_latest_start_date: 'Latest OPT start date',
  opt_completion_limit: 'OPT must be finished by',
  unemployment_days: 'Unemployment days',
  departure_period: 'Grace period to leave or change status',
  stem_filing_window: 'STEM OPT filing window',
  stem_period: 'STEM OPT period',
  stem_12_month_evaluation: '12-month STEM evaluation',
  stem_new_employer_i983: 'New employer: new Form I-983',
  stem_report_loss_of_employment: 'Report loss of employment',
}

const FACT_LABELS: Record<string, string> = {
  program_end_date: 'Program ends',
  opt_recommendation_date: 'DSO recommended OPT',
  opt_start_date: 'OPT starts',
  opt_end_date: 'OPT ends',
  stem_degree: 'STEM degree',
  stem_recommendation_date: 'DSO recommended STEM OPT',
  on_stem_extension: 'On STEM extension',
  jobs: 'Jobs',
  h1b_petition_filed: 'H-1B petition filed',
  h1b_change_of_status: 'H-1B change of status',
  h1b_fiscal_year: 'H-1B fiscal year',
  h1b_petition_outcome: 'H-1B petition outcome',
  h1b_validity_start: 'H-1B validity starts',
  h1b_outcome_date: 'H-1B outcome date',
}

export function ruleTitle(rule: string): string {
  if (RULE_TITLES[rule]) return RULE_TITLES[rule]
  const report = /^stem_validation_report_(\d+)$/.exec(rule)
  if (report) return `STEM validation report ${report[1]}`
  return humanize(rule)
}

export function factLabel(name: string): string {
  return FACT_LABELS[name] ?? humanize(name)
}

function humanize(snake: string): string {
  const words = snake.replace(/_/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const ISO = /^\d{4}-\d{2}-\d{2}$/

export function formatDate(iso: string): string {
  return toDate(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function toDate(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`)
}

export function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && ISO.test(value)
}

export function formatValue(value: unknown): string {
  if (isIsoDate(value)) return formatDate(value)
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (Array.isArray(value)) return value.length === 0 ? 'None' : `${value.length}`
  return String(value)
}

export function formatMs(ms: number): string {
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`
}

/** A countdown such as "48:12", or "3:05:09" when an hour or more is left. */
export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds))
  const pad = (n: number) => String(n).padStart(2, '0')
  const [h, m, sec] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`
}

export function localToday(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Splits text into plain parts and `[8 CFR ...]` citation parts. */
export function splitCitations(text: string): { text: string; citation: boolean }[] {
  const parts: { text: string; citation: boolean }[] = []
  let last = 0
  for (const match of text.matchAll(/\[(8 CFR [^\]]+)\]/g)) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index), citation: false })
    parts.push({ text: match[1] ?? '', citation: true })
    last = match.index + match[0].length
  }
  if (last < text.length) parts.push({ text: text.slice(last), citation: false })
  return parts
}

/** Compact chip text, e.g. "214.2(f)(11)(i)"; same scope as before, without the section sign. */
export function shortCitation(citation: string): string {
  return citation.replace(/^8 CFR (?=214\.2)/, '')
}

const ISO_IN_TEXT = /\b\d{4}-\d{2}-\d{2}\b/g

/**
 * Display only: rewrites every valid YYYY-MM-DD inside running text as "Feb 14, 2026". Strings
 * that only look like dates (month 13, day 32) are left exactly as written.
 */
export function formatDatesInText(text: string): string {
  return text.replace(ISO_IN_TEXT, (match) => {
    const date = toDate(match)
    const valid = !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === match
    return valid ? formatDate(match) : match
  })
}

/**
 * Footnote order for an answer: the citations the text mentions, in order of first mention, then
 * every other available citation in its original order. Only citations in `available` (the quoted
 * provisions) get a number, so a footnote always points at text the reader can open.
 */
export function footnoteOrder(text: string | null, available: string[]): string[] {
  const known = new Set(available)
  const mentioned = text
    ? splitCitations(text)
        .filter((part) => part.citation && known.has(part.text))
        .map((part) => part.text)
    : []
  return [...new Set([...mentioned, ...available])]
}

export type ExplanationPart =
  | { kind: 'text'; text: string }
  | { kind: 'note'; citation: string; n: number | null }

/**
 * An explanation ready to display: dates as "Feb 14, 2026" and each `[8 CFR ...]` as a footnote
 * numbered by `order` (null when the citation is not among the quoted sources). The space before
 * a marker is dropped so "Jun 14, 2026 [1]." reads "Jun 14, 2026[1]." like a printed footnote.
 */
export function explanationParts(text: string, order: string[]): ExplanationPart[] {
  const parts = splitCitations(text)
  return parts.map((part, i): ExplanationPart => {
    if (part.citation) {
      const index = order.indexOf(part.text)
      return { kind: 'note', citation: part.text, n: index === -1 ? null : index + 1 }
    }
    const shown = formatDatesInText(part.text)
    return { kind: 'text', text: parts[i + 1]?.citation ? shown.trimEnd() : shown }
  })
}

/** Whole days from one YYYY-MM-DD to another (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000)
}

const LIVE_STATUSES = new Set<Status>(['open', 'upcoming', 'not_yet_open', 'within_limit'])

/**
 * The deadline to lead with: the nearest closing date on or after `asOf` among rules that still
 * apply; on a tie, the first in the reply's own order. Null when nothing is still ahead.
 */
export function headlineDeadline<F extends { status: Status; closes: string | null }>(
  findings: F[],
  asOf: string,
): (F & { closes: string }) | null {
  let best: (F & { closes: string }) | null = null
  for (const finding of findings) {
    const { closes } = finding
    if (!closes || !LIVE_STATUSES.has(finding.status) || closes < asOf) continue
    if (!best || closes < best.closes) best = { ...finding, closes }
  }
  return best
}

const RECORD_LINE_WIDTH = 36

/**
 * The two decorative machine readable style lines on the Niyam work record. Built only from what
 * the student told us (the program and the dates they gave), padded with "<" fillers.
 */
export function workRecordLines(facts: Record<string, unknown>): [string, string] {
  const stem = facts.on_stem_extension === true || facts.stem_degree === true
  const first = `NIYAM<<F1<${stem ? 'STEM<OPT' : 'OPT'}`
  const dates = Object.values(facts)
    .filter(isIsoDate)
    .map((iso) => iso.replace(/-/g, ''))
    .join('<<')
  const fill = (line: string) => line.slice(0, RECORD_LINE_WIDTH).padEnd(RECORD_LINE_WIDTH, '<')
  return [fill(first), fill(dates)]
}
