/**
 * Turns the tracker inputs into one plain English question for Niyam (the existing onAsk path),
 * so the student gets the cited answer from the backend rules. Only the dates and job facts the
 * student typed go into it. Data contract: a TrackerInput (see count.ts) in, a string out,
 * well under the 2000 character limit of the ask box (at most MAX_JOBS jobs).
 */
import { isDate, type JobPeriod, type TrackerInput } from './count'

function longDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

function describeJob(job: JobPeriod, stem: boolean): string {
  const span = isDate(job.end)
    ? `from ${longDate(job.start)} to ${longDate(job.end)}`
    : `from ${longDate(job.start)}, still working there`
  const facts = [job.related ? 'related to my major' : 'not related to my major']
  if (stem) facts.push(job.fullTime ? 'at least 20 hours a week' : 'under 20 hours a week')
  return `${span} (${facts.join(', ')})`
}

export function trackerMessage(input: TrackerInput): string {
  const parts = ['How many unemployment days have I used, and how many are left?']
  parts.push(`My OPT EAD start date is ${longDate(input.optStart)}.`)
  if (isDate(input.optEnd)) parts.push(`My OPT EAD end date is ${longDate(input.optEnd)}.`)
  parts.push(input.stem ? 'I am on the STEM OPT extension.' : 'I am on regular OPT, not the STEM extension.')
  const jobs = input.jobs.filter((job) => isDate(job.start))
  if (jobs.length === 0) {
    parts.push('I have not had a job since my OPT started.')
  } else {
    const list = jobs.map((job) => describeJob(job, input.stem))
    parts.push(`My jobs: ${list.join('; ')}.`)
  }
  return parts.join(' ')
}
