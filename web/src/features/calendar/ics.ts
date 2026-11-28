/**
 * ics: pure helpers that turn one Niyam answer into an iCalendar (RFC 5545) file.
 * Used by AddToCalendar (the "Add to calendar" action next to "Download PDF" in Results).
 * Data contract: `calendarEvents(reply, asOf?)` lists one all-day event per dated deadline (a window
 * gives an "opens" and a "closes" event); `buildIcs(reply, asOf)` returns the whole file as a
 * string with CRLF line endings, lines folded at 75 octets and TEXT values escaped. `asOf` is the
 * answer's YYYY-MM-DD date and becomes DTSTAMP, so the same answer always yields the same file.
 */
import { formatDatesInText, isIsoDate, ruleTitle, toDate } from '../../lib/format'
import type { Finding, Reply } from '../../lib/types'

export const ICS_FILENAME = 'niyam-deadlines.ics'

export const DISCLAIMER = 'Computed by Niyam from 8 CFR 214.2(f). Not legal advice. Confirm with your DSO.'

/** Reminder offsets, written as RFC 5545 durations before the event starts. */
const REMINDERS = [
  { trigger: '-P7D', text: 'in 7 days' },
  { trigger: '-P1D', text: 'tomorrow' },
] as const

const CRLF = '\r\n'
const MAX_OCTETS = 75

export interface CalendarEvent {
  uid: string
  date: string
  title: string
  finding: Finding
}

/**
 * Every dated deadline in the answer, sorted by date then by the answer's own order. A finding
 * with an `opens` date is a window, so it gets "<rule> opens" and "<rule> closes"; a finding with
 * only `closes` is a single deadline titled by its rule. Rules that do not apply are skipped, and
 * with `asOf` so are dates before it, since an alarm for a past day is noise.
 */
export function calendarEvents(reply: Reply, asOf?: string): CalendarEvent[] {
  const events: (CalendarEvent & { order: number })[] = []
  reply.findings.forEach((finding, index) => {
    if (finding.status === 'not_applicable') return
    const title = ruleTitle(finding.rule)
    const isWindow = isIsoDate(finding.opens)
    if (isWindow && finding.opens) {
      events.push(makeEvent(finding, 'opens', finding.opens, `${title} opens`, index * 2))
    }
    if (isIsoDate(finding.closes)) {
      const name = isWindow ? `${title} closes` : title
      events.push(makeEvent(finding, 'closes', finding.closes, name, index * 2 + 1))
    }
  })
  const ahead = asOf === undefined ? events : events.filter((event) => event.date >= asOf)
  ahead.sort((a, b) => (a.date === b.date ? a.order - b.order : a.date < b.date ? -1 : 1))
  return ahead.map(({ order: _order, ...event }) => event)
}

function makeEvent(finding: Finding, edge: 'opens' | 'closes', date: string, title: string, order: number) {
  const rule = finding.rule.replace(/[^A-Za-z0-9_-]/g, '-')
  return { uid: `${rule}-${edge}-${compact(date)}@niyam`, date, title, finding, order }
}

/** The whole .ics file for one answer. Empty of events when no dated deadline is on or after asOf. */
export function buildIcs(reply: Reply, asOf: string): string {
  const stamp = `${compact(asOf)}T000000Z`
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Niyam//Student work deadlines//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText('Niyam deadlines')}`,
  ]
  for (const event of calendarEvents(reply, asOf)) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${event.uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(event.date)}`,
      `DTEND;VALUE=DATE:${compact(nextDay(event.date))}`,
      `SUMMARY:${escapeText(event.title)}`,
      `DESCRIPTION:${escapeText(describe(event.finding))}`,
    )
    const url = ecfrUrl(event.finding.citation)
    if (url) lines.push(`URL:${url}`)
    lines.push('TRANSP:TRANSPARENT')
    for (const reminder of REMINDERS) {
      lines.push(
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeText(`${event.title} ${reminder.text}`)}`,
        `TRIGGER:${reminder.trigger}`,
        'END:VALARM',
      )
    }
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join(CRLF) + CRLF
}

function describe(finding: Finding): string {
  const parts = [formatDatesInText(finding.summary)]
  for (const assumption of finding.assumptions) parts.push(`Assumes: ${assumption}`)
  parts.push(`Source: ${finding.citation}`, DISCLAIMER)
  return parts.join('\n')
}

/** Links a citation inside 8 CFR 214.2(f) to its paragraph on eCFR, the official text. */
export function ecfrUrl(citation: string): string | null {
  const match = /^8 CFR (214\.2\(f\)(?:\([A-Za-z0-9]+\))*)$/.exec(citation.trim())
  if (!match) return null
  return `https://www.ecfr.gov/current/title-8/chapter-I/subchapter-B/part-214/section-214.2#p-${match[1]}`
}

/** RFC 5545 section 3.3.11: escape backslash, semicolon and comma; newlines become \n. */
export function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n')
}

/**
 * RFC 5545 section 3.1: no line longer than 75 octets (CRLF excluded). Continuation lines start
 * with one space, which counts toward their 75. Splits only between characters, never inside a
 * multi-byte UTF-8 sequence.
 */
export function fold(line: string): string {
  const out: string[] = []
  let current = ''
  let octets = 0
  let limit = MAX_OCTETS
  for (const char of line) {
    const size = utf8Length(char)
    if (octets + size > limit) {
      out.push(current)
      current = ''
      octets = 0
      limit = MAX_OCTETS - 1
    }
    current += char
    octets += size
  }
  out.push(current)
  return out.join(`${CRLF} `)
}

function utf8Length(char: string): number {
  const code = char.codePointAt(0) ?? 0
  if (code < 0x80) return 1
  if (code < 0x800) return 2
  if (code < 0x10000) return 3
  return 4
}

function compact(iso: string): string {
  return iso.replace(/-/g, '')
}

function nextDay(iso: string): string {
  const date = toDate(iso)
  date.setUTCDate(date.getUTCDate() + 1)
  return date.toISOString().slice(0, 10)
}
