/**
 * record: the guided question card's data, as plain functions. Story beat: 1 (Hook).
 *
 * Four topics, each tied to a real rule in src/niyam/rules/opt.py, with at most three dates, an
 * optional yes box and an optional short note. composeMessage turns the filled fields into the
 * one English "message" string that AskForm passes to onAsk; nothing else leaves the card. Dates
 * are sent as YYYY-MM-DD, which the extract stage reads exactly.
 * mrzLines builds the card's machine readable style strip only from what the student typed.
 */

export type TopicId = 'opt' | 'unemployment' | 'stem' | 'capgap'

export type DateKey = 'programEnd' | 'optRec' | 'eadStart' | 'jobStart' | 'jobEnd' | 'optEnd' | 'stemRec'
export type CheckKey = 'stemDegree' | 'h1bFiled'

export interface Values {
  programEnd: string
  optRec: string
  eadStart: string
  jobStart: string
  jobEnd: string
  optEnd: string
  stemRec: string
  stemDegree: boolean
  h1bFiled: boolean
  fiscalYear: string
  note: string
}

export const EMPTY_VALUES: Values = {
  programEnd: '',
  optRec: '',
  eadStart: '',
  jobStart: '',
  jobEnd: '',
  optEnd: '',
  stemRec: '',
  stemDegree: false,
  h1bFiled: false,
  fiscalYear: '',
  note: '',
}

export type FieldKey = DateKey | CheckKey | 'fiscalYear'

export const NOTE_MAX = 300

export interface DateField {
  key: DateKey
  label: string
  required: boolean
}

export interface Topic {
  id: TopicId
  label: string
  /** Short code for the machine readable strip. */
  code: string
  /** Dates shown as single fields, in order; the first one carries id="message". */
  dates: DateField[]
  /** The optional job pair, drawn as one row (Unemployment days only). */
  jobPair: boolean
  /** A required yes box. */
  check: { key: CheckKey; label: string; hint: string } | null
  fiscalYear: boolean
}

export const TOPICS: Topic[] = [
  {
    id: 'opt',
    label: 'OPT filing window',
    code: 'FILING<WINDOW',
    dates: [
      { key: 'programEnd', label: 'Program end date', required: true },
      { key: 'optRec', label: 'DSO recommended OPT on', required: false },
    ],
    jobPair: false,
    check: null,
    fiscalYear: false,
  },
  {
    id: 'unemployment',
    label: 'Unemployment days',
    code: 'UNEMPLOYMENT',
    dates: [
      { key: 'programEnd', label: 'Program end date', required: true },
      { key: 'eadStart', label: 'OPT EAD start date', required: true },
    ],
    jobPair: true,
    check: null,
    fiscalYear: false,
  },
  {
    id: 'stem',
    label: 'STEM extension',
    code: 'STEM<EXTENSION',
    dates: [
      { key: 'optEnd', label: 'OPT end date', required: true },
      { key: 'stemRec', label: 'DSO recommended STEM OPT on', required: false },
    ],
    jobPair: false,
    // The STEM filing rule only runs for a degree on the STEM list, so the card asks instead of
    // assuming it.
    check: {
      key: 'stemDegree',
      label: 'My degree is on the STEM designated degree list',
      hint: 'The STEM extension needs a degree on the STEM list. Tick this if yours is.',
    },
    fiscalYear: false,
  },
  {
    id: 'capgap',
    label: 'Cap-gap',
    code: 'CAP<GAP',
    dates: [{ key: 'optEnd', label: 'OPT end date', required: true }],
    jobPair: false,
    check: {
      key: 'h1bFiled',
      label: 'An H-1B petition was filed for me on or before April 1',
      hint: 'Cap-gap only covers a student with a filed H-1B petition. Tick this if yours was.',
    },
    fiscalYear: true,
  },
]

export function topicById(id: TopicId): Topic {
  return TOPICS.find((t) => t.id === id) ?? (TOPICS[0] as Topic)
}

const ISO = /^\d{4}-\d{2}-\d{2}$/

function validDate(value: string): boolean {
  if (!ISO.test(value)) return false
  const year = Number(value.slice(0, 4))
  return year >= 2000 && year <= 2100
}

// "Program end date" reads "program end date" mid sentence; "OPT end date" keeps its acronym.
const lower = (label: string) => (/^[A-Z][a-z]/.test(label) ? label.charAt(0).toLowerCase() + label.slice(1) : label)

/** Required fields still empty, as short phrases for the hint next to the button. */
export function missingRequired(topic: Topic, v: Values): string[] {
  const missing = topic.dates.filter((d) => d.required && v[d.key] === '').map((d) => lower(d.label))
  if (topic.check && !v[topic.check.key]) missing.push(topic.id === 'stem' ? 'the STEM degree box' : 'the H-1B petition box')
  return missing
}

/**
 * One human hint per field that needs one. The card shows a hint only once that field was
 * touched, so nothing turns red while the student is still on their way to it.
 */
export function fieldErrors(topic: Topic, v: Values): Partial<Record<FieldKey, string>> {
  const errors: Partial<Record<FieldKey, string>> = {}
  for (const d of topic.dates) {
    const value = v[d.key]
    if (value === '' && d.required) errors[d.key] = `Add your ${lower(d.label)}.`
    else if (value !== '' && !validDate(value)) errors[d.key] = 'Check this date, including the year.'
  }
  if (topic.jobPair) {
    if (v.jobStart !== '' && !validDate(v.jobStart)) errors.jobStart = 'Check this date, including the year.'
    if (v.jobEnd !== '' && !validDate(v.jobEnd)) errors.jobEnd = 'Check this date, including the year.'
    else if (v.jobEnd !== '' && v.jobStart === '') errors.jobEnd = 'Add the day this job started too.'
    else if (v.jobEnd !== '' && v.jobStart !== '' && v.jobEnd < v.jobStart)
      errors.jobEnd = 'The job ends before it starts. Check both dates.'
  }
  if (topic.check && !v[topic.check.key]) errors[topic.check.key] = topic.check.hint
  if (topic.fiscalYear && v.fiscalYear !== '') {
    const fy = v.fiscalYear.trim()
    if (!/^\d{4}$/.test(fy) || Number(fy) < 2000 || Number(fy) > 2100)
      errors.fiscalYear = 'Use the 4 digit fiscal year, for example 2027.'
  }
  return errors
}

export function canCompose(topic: Topic, v: Values): boolean {
  return Object.keys(fieldErrors(topic, v)).length === 0 && v.note.length <= NOTE_MAX
}

/**
 * The message sent to the server. Tense follows today's date so the sentence reads naturally;
 * the extract stage reads the ISO dates either way.
 */
export function composeMessage(topic: Topic, v: Values, today: string): string {
  const past = (iso: string) => iso <= today
  const s: string[] = []
  switch (topic.id) {
    case 'opt':
      s.push(`My program ${past(v.programEnd) ? 'ended' : 'ends'} ${v.programEnd}.`)
      if (v.optRec) s.push(`My DSO ${past(v.optRec) ? 'recommended' : 'will recommend'} OPT on ${v.optRec}.`)
      s.push('What is my OPT filing window and latest OPT start date?')
      break
    case 'unemployment':
      s.push(`My program ${past(v.programEnd) ? 'ended' : 'ends'} ${v.programEnd}.`)
      s.push(`My OPT EAD ${past(v.eadStart) ? 'started' : 'starts'} ${v.eadStart}.`)
      if (v.jobStart && v.jobEnd) {
        s.push(`I ${past(v.jobEnd) ? 'worked' : 'work'} one job from ${v.jobStart} to ${v.jobEnd}.`)
      } else if (v.jobStart) {
        s.push(
          past(v.jobStart)
            ? `I started a job on ${v.jobStart} and still work there.`
            : `I start a job on ${v.jobStart}.`,
        )
      }
      s.push('How many unemployment days have I used, and how many are left?')
      break
    case 'stem':
      s.push('My degree is on the STEM designated degree list.')
      s.push(`My OPT ${past(v.optEnd) ? 'ended' : 'ends'} ${v.optEnd}.`)
      if (v.stemRec)
        s.push(`My DSO ${past(v.stemRec) ? 'recommended' : 'will recommend'} STEM OPT on ${v.stemRec}.`)
      s.push('When can I file for the 24-month STEM OPT extension?')
      break
    case 'capgap':
      s.push(`My OPT ${past(v.optEnd) ? 'ended' : 'ends'} ${v.optEnd}.`)
      s.push('An employer filed a cap-subject H-1B petition for me on or before April 1.')
      if (v.fiscalYear.trim()) s.push(`The petition is for fiscal year ${v.fiscalYear.trim()}.`)
      s.push('Does the cap-gap extension cover me, and until when?')
      break
  }
  const note = v.note.trim()
  if (note) s.push(/[.?!]$/.test(note) ? note : `${note}.`)
  return s.join(' ')
}

/** The dates of a topic in card order, as typed (empty ones left out). */
export function typedDates(topic: Topic, v: Values): string[] {
  const keys: DateKey[] = topic.dates.map((d) => d.key)
  if (topic.jobPair) keys.push('jobStart', 'jobEnd')
  return keys.map((k) => v[k]).filter((d) => validDate(d))
}

const MRZ_LEN = 40

function mrzPad(text: string): string {
  const clean = text.toUpperCase().replace(/[^A-Z0-9<]/g, '<')
  return clean.length >= MRZ_LEN ? clean.slice(0, MRZ_LEN) : clean + '<'.repeat(MRZ_LEN - clean.length)
}

/**
 * Two lines in the style of a passport's machine readable zone, built only from what the student
 * typed: the topic code, then their dates (and fiscal year) with "<" fillers. Free text mode
 * passes the ISO dates found in the text.
 */
export function mrzLines(code: string, dates: string[], extra = ''): [string, string] {
  const line2 = [...dates.map((d) => d.replace(/-/g, '')), extra].filter(Boolean).join('<<')
  return [mrzPad(`NIYAM<<F1<OPT<<${code}`), mrzPad(line2)]
}

export function datesInText(text: string): string[] {
  return [...text.matchAll(/\b(\d{4}-\d{2}-\d{2})\b/g)].map((m) => m[1] ?? '').filter(validDate).slice(0, 4)
}
