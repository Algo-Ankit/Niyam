/**
 * UnemploymentTracker: a quick unemployment day calculator drawn as a Niyam work record card
 * (passport and visa language: guilloche paper, mono labels, a round stamp, a machine readable
 * style strip). Placement: Student toolkit section, tab "Unemployment days".
 * The student enters the OPT EAD start date, an optional OPT end date, regular OPT or STEM OPT,
 * and job periods; the card shows days used against the 90 or 150 day limit as day squares.
 * Counting mirrors the backend rules (count.ts). Inputs stay in this browser (storage.ts).
 *
 * Props: `onAsk(message)` (optional) sends a plain English question built from the inputs to
 * Niyam through the existing ask path; the button is hidden without it. `busy` disables that
 * button while an answer is running. `asOf` (optional, YYYY-MM-DD) overrides today.
 */
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'

import { Icon } from '../../components/Icon'
import { Stamp } from '../../components/passport/Stamp'
import { formatDate, localToday } from '../../lib/format'
import {
  countTone,
  countUnemployment,
  jobInverted,
  OPT_LIMIT,
  STEM_LIMIT,
  type JobPeriod,
  type TrackerCount,
  type TrackerInput,
} from './count'
import { trackerMessage } from './message'
import { clearInput, EMPTY_INPUT, isEmpty, loadInput, MAX_JOBS, newJob, saveInput } from './storage'
import './tracker.css'

interface Props {
  onAsk?: (message: string) => void
  busy?: boolean
  asOf?: string
}

const STRIP_WIDTH = 36

function stripLines(input: TrackerInput, count: TrackerCount | null): [string, string] {
  const fill = (line: string) => line.slice(0, STRIP_WIDTH).padEnd(STRIP_WIDTH, '<')
  const first = `NIYAM<<F1<${input.stem ? 'STEM<OPT' : 'OPT'}<<UNEMPLOYMENT`
  const dates = [input.optStart, input.optEnd].filter(Boolean).map((iso) => iso.replace(/-/g, ''))
  const used = count ? [`USED<${String(count.used).padStart(3, '0')}<OF<${count.limit}`] : []
  return [fill(first), fill([...dates, ...used].join('<<'))]
}

export function UnemploymentTracker({ onAsk, busy = false, asOf }: Props) {
  const today = asOf ?? localToday()
  const [input, setInput] = useState<TrackerInput>(loadInput)
  const uid = useId()
  const addRef = useRef<HTMLButtonElement>(null)
  const focusJob = useRef<string | null>(null)

  useEffect(() => {
    if (isEmpty(input)) clearInput()
    else saveInput(input)
  }, [input])

  useEffect(() => {
    if (!focusJob.current) return
    document.getElementById(`${uid}-${focusJob.current}-start`)?.focus()
    focusJob.current = null
  }, [input.jobs, uid])

  const result = countUnemployment(input, today)
  const count = result.kind === 'count' ? result.count : null
  const limit = input.stem ? STEM_LIMIT : OPT_LIMIT
  const tone = count ? countTone(count) : 'ok'
  const optInverted = result.kind === 'inverted'

  const update = (patch: Partial<TrackerInput>) => setInput((prev) => ({ ...prev, ...patch }))
  const updateJob = (id: string, patch: Partial<JobPeriod>) =>
    setInput((prev) => ({ ...prev, jobs: prev.jobs.map((job) => (job.id === id ? { ...job, ...patch } : job)) }))
  const addJob = () => {
    const job = newJob()
    focusJob.current = job.id
    setInput((prev) => ({ ...prev, jobs: [...prev.jobs, job] }))
  }
  const removeJob = (id: string) => {
    setInput((prev) => ({ ...prev, jobs: prev.jobs.filter((job) => job.id !== id) }))
    addRef.current?.focus()
  }
  const clear = () => {
    setInput(EMPTY_INPUT)
    clearInput()
  }

  const canAsk = Boolean(onAsk) && count !== null && !busy
  const summary =
    count === null
      ? optInverted
        ? 'Check your OPT dates'
        : 'Add your OPT start date'
      : count.over > 0
        ? `${count.over} ${count.over === 1 ? 'day' : 'days'} over the limit`
        : `${count.left} ${count.left === 1 ? 'day' : 'days'} left`

  return (
    <section className="tr-card" aria-labelledby={`${uid}-title`} data-tone={tone}>
      <header className="tr-band">
        <span className="tr-code">NIYAM</span>
        <h3 className="tr-band-title" id={`${uid}-title`}>
          Unemployment record
        </h3>
        <span className="tr-code">{input.stem ? 'STEM OPT' : 'F-1 / OPT'}</span>
      </header>

      <div className="tr-body">
        <div className="tr-inputs">
          <div className="tr-dates">
            <div className="field">
              <label className="field-label" htmlFor={`${uid}-start`}>
                OPT start date
              </label>
              <input
                id={`${uid}-start`}
                className="input"
                type="date"
                value={input.optStart}
                onChange={(e) => update({ optStart: e.target.value })}
                aria-describedby={`${uid}-start-hint`}
              />
              <span className="tr-hint" id={`${uid}-start-hint`}>
                On your EAD card
              </span>
            </div>
            <div className="field">
              <label className="field-label" htmlFor={`${uid}-end`}>
                OPT end date
              </label>
              <input
                id={`${uid}-end`}
                className="input"
                type="date"
                value={input.optEnd}
                min={input.optStart || undefined}
                onChange={(e) => update({ optEnd: e.target.value })}
                aria-invalid={optInverted || undefined}
                aria-describedby={`${uid}-end-hint`}
              />
              <span className={`tr-hint${optInverted ? ' is-bad' : ''}`} id={`${uid}-end-hint`}>
                {optInverted ? 'Before your start date' : input.stem ? 'Optional. From your first OPT card' : 'Optional. Counting stops here'}
              </span>
            </div>
          </div>

          <fieldset className="tr-status">
            <legend className="field-label">Status</legend>
            <div className="tr-seg">
              {[false, true].map((stem) => (
                <label key={String(stem)} className="tr-seg-option">
                  <input
                    type="radio"
                    name={`${uid}-status`}
                    checked={input.stem === stem}
                    onChange={() => update({ stem })}
                  />
                  <span>
                    {stem ? 'STEM OPT' : 'OPT'}
                    <span className="tr-seg-limit">{stem ? STEM_LIMIT : OPT_LIMIT} day limit</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="tr-jobs">
            <div className="tr-jobs-head">
              <span className="field-label" id={`${uid}-jobs`}>
                Jobs
              </span>
              <button
                ref={addRef}
                type="button"
                className="btn btn-secondary btn-small"
                onClick={addJob}
                disabled={input.jobs.length >= MAX_JOBS}
              >
                Add job
              </button>
            </div>

            {input.jobs.length === 0 ? (
              <p className="tr-empty">No jobs yet. Every day since your start date counts.</p>
            ) : (
              <>
                <p className="tr-hint tr-jobs-hint" id={`${uid}-jobs-hint`}>
                  Leave End blank if you still work there.
                </p>
                <ol className="tr-job-list" aria-labelledby={`${uid}-jobs`}>
                  <AnimatePresence initial={false}>
                    {input.jobs.map((job, index) => (
                      <JobRow
                        key={job.id}
                        job={job}
                        index={index}
                        idBase={`${uid}-${job.id}`}
                        hintId={`${uid}-jobs-hint`}
                        stem={input.stem}
                        onChange={(patch) => updateJob(job.id, patch)}
                        onRemove={() => removeJob(job.id)}
                      />
                    ))}
                  </AnimatePresence>
                </ol>
              </>
            )}
          </div>
        </div>

        <div className="tr-result">
          <div className="tr-result-inner">
            <span className="label">Days used</span>
            <p className="tr-count">
              <motion.span
                key={count ? count.used : 'none'}
                className="tr-count-num"
                initial={{ opacity: 0.4, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, ease: [0.2, 0.8, 0.2, 1] }}
              >
                {count ? count.used : '--'}
              </motion.span>
              <span className="tr-count-of">/ {limit}</span>
            </p>
            <p className="tr-left">{summary}</p>
            {count && (
              <Stamp
                key={tone}
                className="tr-stamp"
                top={`Limit ${count.limit}`}
                word={tone === 'bad' ? 'Over' : tone === 'warn' ? 'Close' : 'Within'}
                sub="Estimate"
                tone={tone === 'bad' ? 'alert' : 'blue'}
                rotate={-10}
              />
            )}

            <DayBar used={count ? count.used : 0} limit={limit} />

            {count && (
              <p className="tr-range">
                {count.firstDay > today
                  ? `Counting starts ${formatDate(count.firstDay)}`
                  : `${formatDate(count.firstDay)} to ${formatDate(count.lastDay)}`}
              </p>
            )}
            <p className="sr-only" aria-live="polite">
              {count ? `${count.used} of ${count.limit} days used. ${summary}.` : ''}
            </p>

            {onAsk && (
              <div className="tr-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!canAsk}
                  onClick={() => onAsk(trackerMessage(input))}
                >
                  Ask Niyam for the cited answer
                </button>
              </div>
            )}
            <div className="tr-foot">
              <p className="tr-note">Quick estimate, saved only in this browser. Your DSO has the final word.</p>
              {!isEmpty(input) && (
                <button type="button" className="btn btn-ghost btn-small" onClick={clear}>
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="tr-strip" aria-hidden="true">
        {stripLines(input, count).map((line, i) => (
          <span key={i}>{line}</span>
        ))}
      </div>
      <p className="tr-fine">Niyam work record. Not an official document.</p>
    </section>
  )
}

interface RowProps {
  job: JobPeriod
  index: number
  idBase: string
  hintId: string
  stem: boolean
  onChange: (patch: Partial<JobPeriod>) => void
  onRemove: () => void
}

function JobRow({ job, index, idBase, hintId, stem, onChange, onRemove }: RowProps) {
  const number = String(index + 1).padStart(2, '0')
  const inverted = jobInverted(job)
  return (
    <motion.li
      className="tr-job"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
    >
      <span className="tr-job-num" aria-hidden="true">
        <span className="tr-job-word">Job </span>
        {number}
      </span>
      <div className="field tr-job-start">
        <label className="field-label" htmlFor={`${idBase}-start`}>
          Start
        </label>
        <input
          id={`${idBase}-start`}
          className="input"
          type="date"
          value={job.start}
          onChange={(e) => onChange({ start: e.target.value })}
        />
      </div>
      <div className="field tr-job-end">
        <label className="field-label" htmlFor={`${idBase}-end`}>
          End
        </label>
        <input
          id={`${idBase}-end`}
          className="input"
          type="date"
          value={job.end}
          min={job.start || undefined}
          onChange={(e) => onChange({ end: e.target.value })}
          aria-invalid={inverted || undefined}
          aria-describedby={inverted ? `${idBase}-err ${hintId}` : hintId}
        />
      </div>
      <button type="button" className="btn btn-ghost btn-small tr-remove" onClick={onRemove} aria-label={`Remove job ${index + 1}`}>
        <Icon name="cross" />
      </button>
      <div className="tr-job-checks">
        <label className="tr-check">
          <input type="checkbox" checked={job.related} onChange={(e) => onChange({ related: e.target.checked })} />
          <span>Related to my major</span>
        </label>
        {stem && (
          <label className="tr-check">
            <input type="checkbox" checked={job.fullTime} onChange={(e) => onChange({ fullTime: e.target.checked })} />
            <span>20+ hours a week</span>
          </label>
        )}
      </div>
      {inverted && (
        <p className="tr-hint is-bad tr-job-err" id={`${idBase}-err`}>
          End is before start
        </p>
      )}
    </motion.li>
  )
}

/** One square per allowed day; used days fill in, the last allowed day carries the cobalt edge. */
function DayBar({ used, limit }: { used: number; limit: number }) {
  const filled = Math.min(used, limit)
  return (
    <div className="tr-days" aria-hidden="true">
      {Array.from({ length: limit }, (_, i) => (
        <span
          key={i}
          className={`tr-day${i < filled ? ' is-used' : ''}${i === limit - 1 ? ' is-limit' : ''}`}
          style={{ '--i': i } as CSSProperties}
        />
      ))}
    </div>
  )
}
