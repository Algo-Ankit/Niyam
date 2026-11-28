/**
 * AskForm: the question box, drawn as one console card. Its top edge holds a row of example
 * questions (or, for a follow-up, the conversation note and reset), then the textarea, then a
 * bottom bar with the privacy hint and the submit pill. The recorded answer is a quiet action
 * under the card.
 * Story beat 1 (Hook) for the first question; the follow-up variant sits under the latest answer.
 * Props: `busy` and `blockedSeconds` disable asking; `onAsk` receives the trimmed message (3 to
 * 2000 characters); `onSample` plays the recorded answer titled `sampleMessage`; `followUp`,
 * `turnCount` and `onReset` switch to the follow-up variant.
 */
import { useState, type FormEvent, type KeyboardEvent } from 'react'

import { formatCountdown } from '../lib/format'
import { MAX_HISTORY_TURNS } from '../lib/types'
import { Icon } from './Icon'

const EXAMPLES = [
  {
    label: 'Unemployment days',
    text: 'My program ended 2026-05-15. My OPT EAD started 2026-07-01 and I worked at Acme from 2026-08-01 to 2026-10-31. How many unemployment days have I used?',
  },
  {
    label: 'STEM extension',
    text: 'I have a STEM degree and my OPT ends 2027-03-10. When can I file for the STEM extension?',
  },
  {
    label: 'OPT filing window',
    text: 'I graduate on 2027-05-14 and my DSO recommended OPT on 2027-03-01. When can I file, and what is the latest start date?',
  },
]
const MAX = 2000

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

export function AskForm({
  busy,
  blockedSeconds,
  sampleMessage,
  onAsk,
  onSample,
  followUp = false,
  turnCount = 0,
  onReset,
}: Props) {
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

  const inputId = followUp ? 'followup-message' : 'message'
  const hintId = `${inputId}-hint`
  const examplesId = `${inputId}-examples`

  return (
    <form className={followUp ? 'ask ask-followup' : 'ask ask-console'} onSubmit={submit}>
      <label htmlFor={inputId} className="sr-only">
        {followUp
          ? 'Ask a follow-up question or share more dates'
          : 'Describe your situation and ask your question'}
      </label>
      <div className="ask-box">
        {followUp ? (
          <div className="ask-top followup-head">
            <div className="followup-meta">
              <span className="followup-badge label">Follow-up</span>
              <span className="muted small">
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
        ) : (
          <div className="ask-top" role="group" aria-labelledby={examplesId}>
            <span className="ask-top-label label" id={examplesId}>
              Try an example
            </span>
            <div className="ask-tabs">
              {EXAMPLES.map((example) => (
                <button
                  key={example.label}
                  type="button"
                  className={message === example.text ? 'ask-tab is-active' : 'ask-tab'}
                  disabled={busy}
                  onClick={() => setMessage(example.text)}
                >
                  {example.label}
                </button>
              ))}
            </div>
          </div>
        )}
        <textarea
          id={inputId}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={onKeyDown}
          aria-describedby={hintId}
          placeholder={
            followUp
              ? 'Add a missing date, ask what if, or ask about another rule. For example: And my DSO recommended OPT on 2027-03-01.'
              : 'For example: I graduated 2026-05-15 and my DSO recommended OPT on 2026-05-20. When must I file?'
          }
          rows={followUp ? 3 : 4}
          maxLength={MAX}
          disabled={busy}
        />
        <div className="ask-bar">
          <span className="ask-hint" id={hintId}>
            Use exact dates. Leave out your SEVIS ID, passport and A-number.
          </span>
          <button type="submit" className="btn btn-primary ask-submit" disabled={!canAsk}>
            {busy ? (
              <>
                <span className="loader" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                Working
              </>
            ) : blocked ? (
              `Ask again in ${formatCountdown(blockedSeconds)}`
            ) : followUp ? (
              'Ask follow-up'
            ) : (
              'Check my deadlines'
            )}
            <span aria-hidden="true" className="kbd">
              Ctrl Enter
            </span>
          </button>
        </div>
      </div>
      {!followUp && (
        <button type="button" className="ask-sample" disabled={busy} onClick={onSample} title={sampleMessage}>
          <span className="ask-sample-icon" aria-hidden="true">
            <Icon name="play" />
          </span>
          Watch a recorded answer
        </button>
      )}
    </form>
  )
}
