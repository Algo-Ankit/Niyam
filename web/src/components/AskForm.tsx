/**
 * AskForm: the question box.
 * - Hero (first question): a Niyam student work record card laid out like a travel visa foil
 *   (components/passport/PassportCard). A segmented toggle at the top picks how to ask:
 *   "Self prompt" (one text box, the default) or "Guided" (one of four topics plus one to three
 *   dates, a yes box where the rule needs it and an optional note). Guided fields are composed into one plain
 *   English message (components/passport/record.ts). Helper text stays hidden until the student
 *   tries to submit. After the first question is sent, the same card is scanned in place: it
 *   reads the scan state from HeroScanContext (set by App) and shows the six stage stamps as real
 *   server events arrive, then a Checked or Stopped stamp.
 * - Follow-up: a plain free text box under the latest answer, with the conversation reset.
 * Story beat 1 (Hook) for the first question; the follow-up variant sits under the latest answer.
 * Props: `busy` and `blockedSeconds` disable asking; `onAsk` receives the message (3 to 2000
 * characters); `onSample` plays the recorded answer titled `sampleMessage`; `followUp`,
 * `turnCount` and `onReset` switch to the follow-up variant (and, in the hero, `turnCount` and
 * `onReset` drive the conversation line once any question is answered). Optional `initialFields`
 * prefills the guided card (topic, dates, yes boxes as "yes", fiscal year) while the student has
 * not edited it yet; `onFieldsChange` receives the same flat record after each edit (never the
 * note or free text), for a saved profile. Optional `guidedExtra` is drawn as the last full width
 * row of the guided card while it is editable (the "Remember my dates" switch).
 */
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'

import { formatCountdown, formatDate, isIsoDate, localToday } from '../lib/format'
import { MAX_HISTORY_TURNS } from '../lib/types'
import { Icon } from './Icon'
import { PassportCard } from './passport/PassportCard'
import {
  NOTE_MAX,
  TOPICS,
  canCompose,
  composeMessage,
  fieldErrors,
  fieldOrder,
  fieldsFromValues,
  topicById,
  valuesFromFields,
  type DateKey,
  type FieldKey,
  type Fields,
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

type Mode = 'guided' | 'free'

interface Props {
  busy: boolean
  blockedSeconds: number // seconds until the question limit lifts; 0 when asking is allowed
  sampleMessage: string
  onAsk: (message: string) => void
  onSample: () => void
  followUp?: boolean
  turnCount?: number
  onReset?: () => void
  initialFields?: Record<string, string>
  onFieldsChange?: (fields: Record<string, string>) => void
  guidedExtra?: ReactNode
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

/*
 * How to ask: a two option segmented control. Native radios give the arrow keys and the single
 * tab stop; the white thumb slides under the chosen option with a transform only.
 */
function ModeToggle({ mode, disabled, onChange }: { mode: Mode; disabled: boolean; onChange: (mode: Mode) => void }) {
  return (
    <div className="pp-mode" role="radiogroup" aria-label="How to ask" data-mode={mode} aria-disabled={disabled || undefined}>
      <span className="pp-mode-thumb" aria-hidden="true" />
      {(['free', 'guided'] as const).map((m) => (
        <label key={m} className={m === mode ? 'pp-mode-opt is-active' : 'pp-mode-opt'}>
          <input
            type="radio"
            name="pp-mode"
            className="sr-only"
            value={m}
            checked={m === mode}
            disabled={disabled}
            onChange={() => onChange(m)}
          />
          {m === 'guided' ? 'Guided' : 'Self prompt'}
        </label>
      ))}
    </div>
  )
}

/* The hero card: a self prompt box or guided fields, scanned in place once sent. */
function RecordForm({
  busy,
  blockedSeconds,
  sampleMessage,
  onAsk,
  onSample,
  turnCount = 0,
  onReset,
  initialFields,
  onFieldsChange,
  guidedExtra,
}: Props) {
  const scan = useHeroScan()
  const [mode, setMode] = useState<Mode>('free')
  const [topicId, setTopicId] = useState<TopicId>(() => valuesFromFields(initialFields).topicId ?? 'opt')
  const [values, setValues] = useState<Values>(() => valuesFromFields(initialFields).values)
  const [touched, setTouched] = useState<ReadonlySet<FieldKey>>(new Set())
  const [attempted, setAttempted] = useState(false)
  const [edited, setEdited] = useState(false)
  const [message, setMessage] = useState('')
  const elapsed = useElapsed(scan.state === 'scanning' ? scan.startedAt : null)

  const locked = scan.state === 'scanning' || scan.state === 'checked'

  // A saved profile may arrive after the first render: take it while the card is untouched.
  const initialKey = initialFields ? JSON.stringify(initialFields) : ''
  const [seenKey, setSeenKey] = useState(initialKey)
  if (initialKey !== seenKey) {
    setSeenKey(initialKey)
    if (!edited && scan.state === 'idle') {
      const next = valuesFromFields(initialFields)
      setValues(next.values)
      if (next.topicId) setTopicId(next.topicId)
    }
  }

  // Report the card after each edit, never on mount, so an empty card never overwrites a profile.
  const outKey = JSON.stringify(fieldsFromValues(topicId, values))
  const onFieldsChangeRef = useRef(onFieldsChange)
  useEffect(() => {
    onFieldsChangeRef.current = onFieldsChange
  })
  useEffect(() => {
    if (edited) onFieldsChangeRef.current?.(JSON.parse(outKey) as Fields)
  }, [outKey, edited])

  const topic = topicById(topicId)
  const today = localToday()
  const disabled = busy || locked
  const blocked = blockedSeconds > 0

  const errors = fieldErrors(topic, values)
  const composed = composeMessage(topic, values, today)
  const trimmed = message.trim()
  const valid =
    mode === 'guided'
      ? canCompose(topic, values) && composed.length >= 3 && composed.length <= MAX
      : trimmed.length >= 3 && message.length <= MAX
  const canSubmit = !busy && !blocked && !locked

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!canSubmit) return
    if (!valid) {
      // The first marked field takes focus, so its hint is read out and the fix is one step away.
      setAttempted(true)
      const first = mode === 'guided' ? fieldOrder(topic).find((key) => errors[key]) : undefined
      const id = first === undefined || first === topic.dates[0]?.key ? 'message' : `pp-${first}`
      document.getElementById(id)?.focus()
      return
    }
    onAsk(mode === 'guided' ? composed : trimmed)
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit(event)
  }

  function switchMode(next: Mode) {
    // A complete guided card carries over as editable words, so nothing typed is lost.
    if (next === 'free' && canCompose(topic, values) && trimmed === '') setMessage(composed)
    setAttempted(false)
    setMode(next)
  }

  function pickTopic(id: TopicId) {
    setTopicId(id)
    setAttempted(false)
    setEdited(true)
  }

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }))
    setEdited(true)
  }
  const touch = (key: FieldKey) => setTouched((t) => (t.has(key) ? t : new Set(t).add(key)))
  // Hints wait for a submit attempt; before that, only a filled field that was left can show one.
  const errorFor = (key: FieldKey) =>
    attempted || (touched.has(key) && values[key] !== '' && values[key] !== false) ? errors[key] : undefined

  const askedOn = formatDate(scan.asOf ?? today)

  // --n orders the one time highlight that runs across the fields while the card is scanned.
  let order = 0
  const cell = (opts: {
    key: string
    id: string
    label: string
    optional?: boolean
    wide?: boolean
    error?: string | undefined
    children: ReactNode
  }) => (
    <div
      key={opts.key}
      className={`pp-field${opts.wide ? ' pp-wide' : ''}${opts.error ? ' has-error' : ''}`}
      style={{ '--n': order++ } as CSSProperties}
    >
      <label htmlFor={opts.id} className="pp-label">
        <span>{opts.label}</span>
        {opts.optional && <span className="pp-opt">optional</span>}
      </label>
      {opts.children}
      {opts.error && (
        <span className="pp-error" id={`${opts.id}-error`}>
          {opts.error}
        </span>
      )}
    </div>
  )

  const dateCell = (key: DateKey, label: string, required: boolean, first: boolean) => {
    const id = first ? 'message' : `pp-${key}`
    const error = errorFor(key)
    return cell({
      key,
      id,
      label,
      optional: !required,
      error,
      children: locked ? (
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
      ),
    })
  }

  const check = topic.check
  const checkError = check ? errorFor(check.key) : undefined

  const guidedFields = (
    <div className="pp-fields">
      <fieldset className="pp-field pp-wide pp-topics" style={{ '--n': order++ } as CSSProperties} disabled={disabled}>
        <legend className="pp-label">Topic</legend>
        <div className="pp-topic-row">
          {TOPICS.map((t) => (
            <label key={t.id} className={t.id === topicId ? 'pp-topic is-active' : 'pp-topic'}>
              <input
                type="radio"
                name="pp-topic"
                className="sr-only"
                value={t.id}
                checked={t.id === topicId}
                onChange={() => pickTopic(t.id)}
              />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>

      {topic.dates.map((d, i) => dateCell(d.key, d.short, d.required, i === 0))}

      {topic.jobPair && dateCell('jobStart', 'Job start', false, false)}
      {topic.jobPair && dateCell('jobEnd', 'Job end', false, false)}

      {topic.fiscalYear &&
        cell({
          key: 'fiscalYear',
          id: 'pp-fiscalYear',
          label: 'H-1B fiscal year',
          optional: true,
          error: errorFor('fiscalYear'),
          children: locked ? (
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
          ),
        })}

      {check && (
        <div
          className={`pp-field${topic.fiscalYear ? '' : ' pp-wide'}${checkError ? ' has-error' : ''}`}
          style={{ '--n': order++ } as CSSProperties}
        >
          <span className="pp-label" id="pp-check-title">
            {check.title}
          </span>
          <label className="pp-check">
            <input
              id={`pp-${check.key}`}
              type="checkbox"
              className="pp-checkbox"
              checked={values[check.key]}
              required
              disabled={disabled}
              aria-labelledby="pp-check-title pp-check-text"
              aria-invalid={checkError ? true : undefined}
              aria-describedby={checkError ? 'pp-check-error' : undefined}
              onChange={(e) => set(check.key, e.target.checked)}
            />
            <span id="pp-check-text">{check.label}</span>
          </label>
          {checkError && (
            <span className="pp-error" id="pp-check-error">
              {checkError}
            </span>
          )}
        </div>
      )}

      {cell({
        key: 'note',
        id: 'pp-note',
        label: 'Note',
        optional: true,
        wide: true,
        children: locked ? (
          <Printed id="pp-note" value={values.note.trim()} text />
        ) : (
          <input
            id="pp-note"
            className="pp-input pp-note"
            type="text"
            autoComplete="off"
            maxLength={NOTE_MAX}
            placeholder="Anything else"
            value={values.note}
            disabled={disabled}
            onChange={(e) => set('note', e.target.value)}
          />
        ),
      })}

      {guidedExtra && !locked && (
        <div className="pp-field pp-wide pp-extra" style={{ '--n': order++ } as CSSProperties}>
          {guidedExtra}
        </div>
      )}
    </div>
  )

  const freeError = mode === 'free' && attempted && !valid ? 'Add your question, with exact dates.' : undefined
  const freeField = (
    <div className={freeError ? 'pp-field pp-free has-error' : 'pp-field pp-free'} style={{ '--n': 0 } as CSSProperties}>
      <label htmlFor="message" className="pp-label">
        <span>Your question</span>
        {/* The server accepts at most MAX characters; maxLength already enforces it, so the count is visual only. */}
        <span className={message.length >= MAX * 0.9 ? 'pp-count is-near' : 'pp-count'} aria-hidden="true">
          {message.length}/{MAX}
        </span>
      </label>
      <textarea
        id="message"
        className="pp-input pp-textarea"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={onKeyDown}
        aria-invalid={freeError ? true : undefined}
        aria-describedby={freeError ? 'message-error message-hint' : 'message-hint'}
        placeholder="For example: I graduated 2026-05-15 and my DSO recommended OPT on 2026-05-20. When must I file?"
        rows={4}
        maxLength={MAX}
        disabled={disabled}
      />
      {freeError && (
        <span className="pp-error" id="message-error">
          {freeError}
        </span>
      )}
      <span className="pp-hint" id="message-hint">
        Use exact dates. {PRIVACY}
      </span>
    </div>
  )

  const actions = (
    <div className="pp-actions" inert={locked}>
      <span className="pp-attempt" aria-hidden="true">
        {attempted && !valid && mode === 'guided' ? 'Fill the marked fields.' : ''}
      </span>
      <button type="submit" className="btn btn-primary pp-submit" disabled={!canSubmit}>
        <SubmitLabel busy={busy} blocked={blocked} seconds={blockedSeconds} idle="Check my deadlines" />
      </button>
    </div>
  )

  const slow = scan.state === 'scanning' && elapsed >= SLOW_AFTER_MS
  const note = currentStageNote(scan.times, scan.state === 'scanning')
  const scanRow = (
    <div className="pp-scanrow" inert={!locked}>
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
        toolbar={<ModeToggle mode={mode} disabled={disabled} onChange={switchMode} />}
        slot={
          <>
            {actions}
            {scanRow}
          </>
        }
        stamps={stamps}
        askedOn={askedOn}
      >
        <div className="pp-pane" key={mode}>
          {mode === 'guided' ? guidedFields : freeField}
        </div>
      </PassportCard>

      <p className="sr-only" aria-live="polite">
        {scan.state === 'checked'
          ? 'Checked. Your answer is below the card.'
          : scan.state === 'failed'
            ? 'The check stopped. The reason is below the card.'
            : ''}
      </p>

      {turnCount > 0 && onReset ? (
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
