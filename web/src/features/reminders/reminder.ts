/**
 * Pure helpers for per deadline reminders, with no backend and no network calls.
 * Used by RemindMe (the "Remind me" menu on each rule card) and exported for tests or other views.
 * Data contract: a Finding with a `closes` date (YYYY-MM-DD) and the answer's `asOf` date. Every
 * reminder is one all day event on the closing date. Calendar links carry only the rule title,
 * the date, the rule summary and its citation; nothing is sent until the student picks a link.
 */
import { formatDate, formatDatesInText, ruleTitle, toDate } from '../../lib/format'
import type { Finding, Status } from '../../lib/types'

/** The official text of 8 CFR 214.2(f) on eCFR, the same link the footer uses. */
export const RULE_SOURCE_URL =
  'https://www.ecfr.gov/current/title-8/chapter-I/subchapter-B/part-214/section-214.2#p-214.2(f)'

/** Statuses where the date is still ahead of the student, so a reminder makes sense. */
const REMINDABLE = new Set<Status>(['open', 'upcoming', 'not_yet_open', 'within_limit'])

export interface ReminderEvent {
  /** Stable id for the .ics UID and the file name. */
  id: string
  title: string
  /** The rule's plain name, used in alarm text. */
  label: string
  /** The closing date, YYYY-MM-DD. */
  date: string
  /** The day after, YYYY-MM-DD: all day events end on the next day (exclusive). */
  endDate: string
  /** Plain text body: summary, citation, source link, disclaimer. Newlines separate lines. */
  details: string
}

/** True when the finding has a closing date on or after `asOf` and still applies. */
export function canRemind(
  finding: Pick<Finding, 'closes' | 'status'>,
  asOf: string,
): finding is Pick<Finding, 'status'> & { closes: string } {
  return finding.closes !== null && finding.closes >= asOf && REMINDABLE.has(finding.status)
}

export function addDays(iso: string, days: number): string {
  return new Date(toDate(iso).getTime() + days * 86_400_000).toISOString().slice(0, 10)
}

/** "OPT filing window: last day", or "OPT must be finished by today" for titles ending in "by". */
export function reminderTitle(rule: string): string {
  const title = ruleTitle(rule)
  return / by$/.test(title) ? `${title} today` : `${title}: last day`
}

export function buildEvent(finding: Finding & { closes: string }, asOf: string): ReminderEvent {
  const details = [
    formatDatesInText(finding.summary),
    '',
    `Rule: ${finding.citation}`,
    `Read the rule: ${RULE_SOURCE_URL}`,
    '',
    `Worked out by Niyam on ${formatDate(asOf)}. Not legal advice. Confirm with your DSO.`,
  ].join('\n')
  return {
    id: `${finding.rule.replace(/[^a-z0-9]+/gi, '-')}-${finding.closes}`,
    title: reminderTitle(finding.rule),
    label: ruleTitle(finding.rule),
    date: finding.closes,
    endDate: addDays(finding.closes, 1),
    details,
  }
}

const compact = (iso: string) => iso.replace(/-/g, '')

/** Google Calendar "create event" link with an all day YYYYMMDD/YYYYMMDD range. */
export function googleCalendarUrl(event: ReminderEvent): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${compact(event.date)}/${compact(event.endDate)}`,
    details: event.details,
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

/** Outlook on the web "new event" link, all day. */
export function outlookCalendarUrl(event: ReminderEvent): string {
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: event.title,
    startdt: event.date,
    enddt: event.endDate,
    allday: 'true',
    body: event.details,
  })
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`
}

/** RFC 5545 TEXT escaping: backslash, semicolon, comma, and newlines as a literal \n. */
export function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n')
}

/**
 * Folds a content line at 75 octets (RFC 5545 3.1); continuation lines start with one space.
 * Folding counts UTF-8 bytes and never splits an escape such as \n, so strict parsers cope.
 */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder()
  const out: string[] = []
  let current = ''
  let bytes = 0
  for (const char of line.match(/\\.|[\s\S]/gu) ?? []) {
    const size = encoder.encode(char).length
    const limit = out.length === 0 ? 75 : 74
    if (bytes + size > limit) {
      out.push(current)
      current = ''
      bytes = 0
    }
    current += char
    bytes += size
  }
  out.push(current)
  return out.join('\r\n ')
}

function utcStamp(now: Date): string {
  return now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

/**
 * One VEVENT on the closing date with two display alarms. All day events start at local
 * midnight, so the alarms are set to 9:00 in the morning: -P6DT15H is 7 days before, -PT15H is
 * the day before.
 */
export function buildIcs(event: ReminderEvent, now: Date = new Date()): string {
  const joiner = / by$/.test(event.label) ? '' : ','
  const alarm = (trigger: string, when: string) => [
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Deadline ${when}: ${event.label}${joiner} ${formatDate(event.date)}`)}`,
    `TRIGGER:${trigger}`,
    'END:VALARM',
  ]
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Niyam//Deadline reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}@niyam`,
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART;VALUE=DATE:${compact(event.date)}`,
    `DTEND;VALUE=DATE:${compact(event.endDate)}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(event.details)}`,
    `URL:${RULE_SOURCE_URL}`,
    'TRANSP:TRANSPARENT',
    ...alarm('-P6DT15H', 'in 7 days'),
    ...alarm('-PT15H', 'tomorrow'),
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.map(foldIcsLine).join('\r\n') + '\r\n'
}

export function icsFileName(event: ReminderEvent): string {
  return `niyam-${event.id.toLowerCase()}.ics`
}

/** Saves the .ics through a temporary object URL; the file never leaves the browser. */
export function downloadIcs(event: ReminderEvent): void {
  const blob = new Blob([buildIcs(event)], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = icsFileName(event)
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
