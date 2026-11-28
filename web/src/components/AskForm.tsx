/**
 * AskForm: the question box.
 * - Hero (first question): a Niyam student work record card. The student picks one of four
 *   topics, fills one to three dates (and a yes box where the rule needs it), adds an optional
 *   short note and presses one button. The fields are composed into one plain English message
 *   (components/passport/record.ts). "Write it in your own words" swaps the fields for the free
 *   text box. After the first question is sent, the same card is scanned in place: it reads the
 *   scan state from HeroScanContext (set by App) and shows the six stage stamps as real server
 *   events arrive, then a Checked or Stopped stamp.
 * - Follow-up: a plain free text box under the latest answer, with the conversation reset.
 * Story beat 1 (Hook) for the first question; the follow-up variant sits under the latest answer.
 * Props: `busy` and `blockedSeconds` disable asking; `onAsk` receives the message (3 to 2000
 * characters); `onSample` plays the recorded answer titled `sampleMessage`; `followUp`,
 * `turnCount` and `onReset` switch to the follow-up variant (and, in the hero, `turnCount` and
 * `onReset` drive the conversation line once the card is checked).
 */
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from 'react'

import { formatCountdown, formatDate, isIsoDate, localToday } from '../lib/format'
import { MAX_HISTORY_TURNS } from '../lib/types'
import { Icon } from './Icon'
import { PassportCard } from './passport/PassportCard'
import {
  EMPTY_VALUES,
  NOTE_MAX,
  TOPICS,
  canCompose,
  composeMessage,
  datesInText,
  fieldErrors,
  missingRequired,
  mrzLines,
  topicById,
  typedDates,
  type DateKey,
  type FieldKey,
  type TopicId,
  type Values,
} from './passport/record'
import { useHeroScan } from './passport/scan'
import { StageStamps, currentStageNote } from './passport/StageStamps'
import { Stamp } from './passport/Stamp'
import { useElapsed } from './passport/useElapsed'

const MAX = 2000
const SLOW_AFTER_MS = 15_000 // D74
const DEADLINE_S = 50 // the server's ask deadline, ASK_DEADLINE_SECONDS (D71)
const PRIVACY = 'Leave out your SEVIS ID, passport and A-number.'

interface Props {
  busy: boolean
  blockedSeconds: number // seconds until the question limit lifts; 0 when asking is allowed
  sampleMessage: string
  onAsk: (message: string) => void
  onSample: () => void
  followUp?: boolean
  turnCount?: number
  onReset?: () => void
}

export function AskForm(props: Props) {
  return props.followUp ? <FollowUpForm {...props} /> : <RecordForm {...props} />
}

function SubmitLabel({ busy, blocked, seconds, idle }: { busy: boolean; blocked: boolean; seconds: number; idle: string }) {
  if (busy)
    return (
      <>
        <span className="loader" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        Working
      </>
    )
  return <>{blocked ? `Ask again in ${formatCountdown(seconds)}` : idle}</>
}

/* The hero card: guided fields by default, free text on request, scanned in place once sent. */
function RecordForm({ busy, blockedSeconds, sampleMessage, onAsk, onSample, turnCount = 0, onReset }: Props) {
  const scan = useHeroScan()
  const [mode, setMode] = useState<'guided' | 'free'>('guided')
  const [topicId, setTopicId] = useState<TopicId>('opt')
  const [values, setValues] = useState<Values>(EMPTY_VALUES)
  const [touched, setTouched] = useState<ReadonlySet<FieldKey>>(new Set())
  const [message, setMessage] = useState('')
  const switched = useRef(false)
  const elapsed = useElapsed(scan.state === 'scanning' ? scan.startedAt : null)

  // After a mode switch, the first control of the new mode takes focus (never on first render).
  useEffect(() => {
    if (!switched.current) return
    document.getElementById('message')?.focus()
  }, [mode])

  const topic = topicById(topicId)
  const today = localToday()
  const locked = scan.state === 'scanning' || scan.state === 'checked'
  const disabled = busy || locked
  const blocked = blockedSeconds > 0

  const errors = fieldErrors(topic, values)
  const composed = composeMessage(topic, values, today)
  const trimmed = message.trim()
  const valid =
    mode === 'guided'
      ? canCompose(topic, values) && composed.length >= 3 && composed.length <= MAX
      : trimmed.length >= 3 && message.length <= MAX
  const canAsk = valid && !busy && !blocked && !locked

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!canAsk) return
    onAsk(mode === 'guided' ? composed : trimmed)
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit(event)
  }

  function switchMode(next: 'guided' | 'free') {
    // A complete guided card carries over as editable words, so nothing typed is lost.
    if (next === 'free' && canCompose(topic, values) && trimmed === '') setMessage(composed)
    switched.current = true
    setMode(next)
  }

  const set = <K extends keyof Values>(key: K, value: Values[K]) => setValues((v) => ({ ...v, [key]: value }))
  const touch = (key: FieldKey) => setTouched((t) => (t.has(key) ? t : new Set(t).add(key)))
  const errorFor = (key: FieldKey) => (touched.has(key) ? errors[key] : undefined)

  const showScanRow = locked
  const mrz =
    mode === 'guided'
      ? mrzLines(topic.code, typedDates(topic, values), topic.fiscalYear && /^\d{4}$/.test(values.fiscalYear) ? `FY${values.fiscalYear}` : '')
      : mrzLines('QUESTION', datesInText(message))
  const askedOn = formatDate(scan.asOf ?? today)
  const missing = mode === 'guided' ? missingRequired(topic, values) : []
  const hint =
    mode === 'guided' && missing.length > 0 ? `Still needed: ${missing.join(', ')}.` : mode === 'free' ? `Use exact dates. ${PRIVACY}` : PRIVACY

  let order = 0
  const dateField = (key: DateKey, label: string, required: boolean, first: boolean) => {
    const id = first ? 'message' : `pp-${key}`
    const error = errorFor(key)
    return (
      <div key={key} className={error ? 'pp-field has-error' : 'pp-field'} style={{ '--n': order++ } as CSSProperties}>
        <label htmlFor={id} className="pp-label">
          {label}
          {!required && <span className="pp-opt"> (optional)</span>}
        </label>
        {locked ? (
          <Printed id={id} value={values[key]} />
        ) : (
          <input
            id={id}
            className="pp-input"
            type="date"
            min="2000-01-01"
            max="2100-12-31"
            value={values[key]}
            required={required}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(e) => set(key, e.target.value)}
            onBlur={() => touch(key)}
          />
        )}
        {error && (
          <span className="pp-error" id={`${id}-error`}>
            {error}
          </span>
        )}
      </div>
    )
  }

  const guidedFields = (
    <div className="pp-fields">
      {topic.dates.map((d, i) => dateField(d.key, d.label, d.required, i === 0))}

      {topic.fiscalYear && (
        <div className={errorFor('fiscalYear') ? 'pp-field has-error' : 'pp-field'} style={{ '--n': order++ } as CSSProperties}>
          <label htmlFor="pp-fiscalYear" className="pp-label">
            H-1B fiscal year<span className="pp-opt"> (optional)</span>
          </label>
          {locked ? (
            <Printed id="pp-fiscalYear" value={values.fiscalYear} />
          ) : (
            <input
              id="pp-fiscalYear"
              className="pp-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              placeholder="2027"
              value={values.fiscalYear}
              disabled={disabled}
              aria-invalid={errorFor('fiscalYear') ? true : undefined}
              aria-describedby={errorFor('fiscalYear') ? 'pp-fiscalYear-error' : undefined}
              onChange={(e) => set('fiscalYear', e.target.value.replace(/\D/g, ''))}
              onBlur={() => touch('fiscalYear')}
            />
          )}
          {errorFor('fiscalYear') && (
            <span className="pp-error" id="pp-fiscalYear-error">
              {errorFor('fiscalYear')}
            </span>
          )}
        </div>
      )}

      {topic.jobPair && (
        <fieldset
          className={errorFor('jobStart') || errorFor('jobEnd') ? 'pp-field pp-wide has-error' : 'pp-field pp-wide'}
          style={{ '--n': order++ } as CSSProperties}
          disabled={disabled}
        >
          <legend className="pp-label">
            One job<span className="pp-opt"> (optional)</span>
          </legend>
          <div className="pp-pair">
            {(['jobStart', 'jobEnd'] as const).map((key) => (
              <span key={key} className="pp-pair-item">
                <label htmlFor={`pp-${key}`} className="pp-sublabel">
                  {key === 'jobStart' ? 'Started' : 'Ended'}
                </label>
                {locked ? (
                  <Printed id={`pp-${key}`} value={values[key]} />
                ) : (
                  <input
                    id={`pp-${key}`}
                    className="pp-input"
                    type="date"
                    min="2000-01-01"
                    max="2100-12-31"
                    value={values[key]}
                    aria-invalid={errorFor(key) ? true : undefined}
                    aria-describedby={errorFor(key) ? `pp-${key}-error` : undefined}
                    onChange={(e) => set(key, e.target.value)}
                    onBlur={() => touch(key)}
                  />
                )}
              </span>
            ))}
          </div>
          {(['jobStart', 'jobEnd'] as const).map(
            (key) =>
              errorFor(key) && (
                <span key={key} className="pp-error" id={`pp-${key}-error`}>
                  {errorFor(key)}
                </span>
              ),
          )}
        </fieldset>
      )}

      {topic.check && (
        <div className={errorFor(topic.check.key) ? 'pp-field pp-wide has-error' : 'pp-field pp-wide'} style={{ '--n': order++ } as CSSProperties}>
          <label className="pp-check">
            <input
              type="checkbox"
              className="pp-checkbox"
              checked={values[topic.check.key]}
              required
              disabled={disabled}
              aria-invalid={errorFor(topic.check.key) ? true : undefined}
              aria-describedby={errorFor(topic.check.key) ? 'pp-check-error' : undefined}
              onChange={(e) => {
                const key = topic.check?.key
                if (!key) return
                set(key, e.target.checked)
                touch(key)
              }}
            />
            <span>{topic.check.label}</span>
          </label>
          {errorFor(topic.check.key) && (
            <span className="pp-error" id="pp-check-error">
              {errorFor(topic.check.key)}
            </span>
          )}
        </div>
      )}

      <div className="pp-field pp-wide" style={{ '--n': order++ } as CSSProperties}>
        <label htmlFor="pp-note" className="pp-label">
          Note<span className="pp-opt"> (optional)</span>
        </label>
        {locked ? (
          <Printed id="pp-note" value={values.note.trim()} text />
        ) : (
          <input
            id="pp-note"
            className="pp-input pp-note"
            type="text"
            autoComplete="off"
            maxLength={NOTE_MAX}
            placeholder="Anything else, for example a job change"
            value={values.note}
            disabled={disabled}
            onChange={(e) => set('note', e.target.value)}
          />
        )}
      </div>
    </div>
  )

  const freeField = (
    <div className="pp-field pp-free" style={{ '--n': 0 } as CSSProperties}>
      <label htmlFor="message" className="pp-label">
        Your situation and question
      </label>
      <textarea
        id="message"
        className="pp-input pp-textarea"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={onKeyDown}
        aria-describedby="message-hint"
        placeholder="For example: I graduated 2026-05-15 and my DSO recommended OPT on 2026-05-20. When must I file?"
        rows={4}
        maxLength={MAX}
        disabled={disabled}
      />
    </div>
  )

  const band =
    mode === 'guided' ? (
      <fieldset className="pp-topics" disabled={disabled}>
        <legend className="sr-only">Topic</legend>
        <div className="pp-topic-row">
          {TOPICS.map((t) => (
            <label key={t.id} className={t.id === topicId ? 'pp-topic is-active' : 'pp-topic'}>
              <input
                type="radio"
                name="pp-topic"
                className="sr-only"
                value={t.id}
                checked={t.id === topicId}
                onChange={() => setTopicId(t.id)}
              />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>
    ) : null

  const actions = (
    <div className="pp-actions" inert={showScanRow}>
      <div className="pp-actions-text">
        <span className="pp-hint" id="message-hint">
          {hint}
        </span>
        <button type="button" className="pp-link" disabled={disabled} onClick={() => switchMode(mode === 'guided' ? 'free' : 'guided')}>
          {mode === 'guided' ? 'Write it in your own words' : 'Use the guided card'}
        </button>
      </div>
      <button type="submit" className="btn btn-primary pp-submit" disabled={!canAsk}>
        <SubmitLabel busy={busy} blocked={blocked} seconds={blockedSeconds} idle="Check my deadlines" />
      </button>
    </div>
  )

  const slow = scan.state === 'scanning' && elapsed >= SLOW_AFTER_MS
  const note = currentStageNote(scan.times, scan.state === 'scanning')
  const scanRow = (
    <div className="pp-scanrow" inert={!showScanRow}>
      {scan.showStages || scan.state === 'scanning' ? (
        <StageStamps times={scan.times} running={scan.state === 'scanning'} failed={false} />
      ) : null}
      <p className={slow ? 'pp-scan-note is-slow' : 'pp-scan-note'}>
        <span className="pp-scan-status">
          {scan.state === 'scanning' ? `Scanning ${(elapsed / 1000).toFixed(1)} s` : 'Checked'}
        </span>
        <span className="pp-scan-text">
          {slow
            ? `The model is slow right now. Still working; it stops at ${DEADLINE_S} s.`
            : scan.state === 'scanning'
              ? note
              : 'Your answer is below.'}
        </span>
      </p>
    </div>
  )

  const stamps = (
    <>
      {scan.showStages && locked && scan.times.rules !== undefined && (
        <Stamp className="pp-stamp-deadline" word="Deadline" top="Computed" sub="By code" rotate={9} />
      )}
      {scan.state === 'checked' && scan.showStages && (
        <Stamp className="pp-stamp-checked" word="Checked" top="Niyam" sub={askedOn} rotate={-8} />
      )}
      {scan.state === 'failed' && (
        <Stamp className="pp-stamp-checked" word="Stopped" top="Niyam" sub="See below" tone="alert" rotate={-8} />
      )}
    </>
  )

  return (
    <form className="ask ask-record" onSubmit={submit} noValidate>
      <PassportCard
        state={scan.state}
        band={band}
        slot={
          <>
            {actions}
            {scanRow}
          </>
        }
        stamps={stamps}
        mrz={mrz}
        askedOn={askedOn}
      >
        {mode === 'guided' ? guidedFields : freeField}
      </PassportCard>

      <p className="sr-only" aria-live="polite">
        {scan.state === 'checked'
          ? 'Checked. Your answer is below the card.'
          : scan.state === 'failed'
            ? 'The check stopped. The reason is below the card.'
            : ''}
      </p>

      {scan.state === 'checked' && onReset ? (
        <div className="session-bar">
          <span className="session-text">
            Conversation in progress: {turnCount} {turnCount === 1 ? 'question' : 'questions'}. Kept in
            this tab only and cleared when you reload or leave.
          </span>
          <button type="button" className="ask-pill" disabled={busy} onClick={onReset}>
            New conversation
          </button>
        </div>
      ) : (
        <button type="button" className="ask-sample" disabled={busy || locked} onClick={onSample} title={sampleMessage}>
          <span className="ask-sample-icon" aria-hidden="true">
            <Icon name="play" />
          </span>
          Watch a recorded answer
        </button>
      )}
    </form>
  )
}

/*
 * A field's value printed on the card once it is sent: dates read "May 15, 2026", an empty
 * optional field reads "Not given". Same box as the input, so nothing moves.
 */
function Printed({ id, value, text = false }: { id: string; value: string; text?: boolean }) {
  return (
    <span id={id} className={text ? 'pp-input pp-printed pp-printed-text' : 'pp-input pp-printed'}>
      {value === '' ? <span className="pp-none">Not given</span> : text || !isIsoDate(value) ? value : formatDate(value)}
    </span>
  )
}

/* The follow-up box under the latest answer: free text, with the conversation reset. */
function FollowUpForm({ busy, blockedSeconds, onAsk, turnCount = 0, onReset }: Props) {
  const [message, setMessage] = useState('')
  const trimmed = message.trim()
  const valid = trimmed.length >= 3 && message.length <= MAX
  const blocked = blockedSeconds > 0
  const canAsk = valid && !busy && !blocked

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!canAsk) return
    onAsk(trimmed)
    setMessage('')
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit(event)
  }

  return (
    <form className="ask ask-followup" onSubmit={submit}>
      <label htmlFor="followup-message" className="sr-only">
        Ask a follow-up question or share more dates
      </label>
      <div className="ask-box">
        <div className="followup-head">
          <div className="followup-meta">
            <span className="followup-badge">Follow-up</span>
            <span className="followup-note">
              Remembers up to {MAX_HISTORY_TURNS} questions on this page. {turnCount} asked so far,
              cleared when you reload or leave.
            </span>
          </div>
          {onReset && (
            <button type="button" className="ask-pill" disabled={busy} onClick={onReset}>
              New conversation
            </button>
          )}
        </div>
        <textarea
          id="followup-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={onKeyDown}
          aria-describedby="followup-message-hint"
          placeholder="Add a missing date, ask what if, or ask about another rule. For example: And my DSO recommended OPT on 2027-03-01."
          rows={3}
          maxLength={MAX}
          disabled={busy}
        />
        <div className="ask-bar">
          <span className="ask-hint" id="followup-message-hint">
            Use exact dates. {PRIVACY}
          </span>
          <button type="submit" className="btn btn-primary ask-submit" disabled={!canAsk}>
            <SubmitLabel busy={busy} blocked={blocked} seconds={blockedSeconds} idle="Ask follow-up" />
          </button>
        </div>
      </div>
    </form>
  )
}
