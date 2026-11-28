/**
 * Results: one answer. The question and its explanation (dates written out, citations as numbered
 * footnotes into the Sources list), a boarding pass for the headline deadline, the timeline, one
 * card per rule (status, countdown, "Remind me"), what to prepare (checklists), what Niyam
 * understood and still needs, the numbered sources and feedback. The answer's actions row holds
 * "Download PDF" (prints this answer's PrintSheet), "Add to calendar" (an .ics of every date) and
 * "Share with your DSO" (a link carrying the dates and question).
 * Story beat: none (answer flow). Props: `reply` from /api/ask, `asOf` (YYYY-MM-DD), `sample` for
 * the recorded answer (no feedback), `turnPrefix` keeps source ids unique across turns.
 */
import { motion, type Variants } from 'motion/react'
import { useRef, useState } from 'react'

import { AddToCalendar, calendarEvents } from '../features/calendar'
import { ChecklistsForAnswer } from '../features/checklists'
import { Countdown } from '../features/countdown'
import { RemindMe } from '../features/reminders'
import { ShareButton } from '../features/share'
import { sendFeedback } from '../lib/api'
import {
  STATUS_INFO,
  explanationParts,
  factLabel,
  footnoteOrder,
  formatDate,
  formatDatesInText,
  formatValue,
  headlineDeadline,
  ruleTitle,
  shortCitation,
} from '../lib/format'
import type { Finding, Reply } from '../lib/types'
import { Icon } from './Icon'
import { PrintSheet } from './print/PrintSheet'
import { printSheet } from './print/printing'
import { Sources } from './Sources'
import { Timeline } from './Timeline'

const EASE = [0.2, 0.8, 0.2, 1] as const
const rise: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32, ease: EASE } },
}
const list: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } }

const PASS_DAYS = 12

interface Props {
  reply: Reply
  asOf: string
  sample: boolean
  turnPrefix?: string
}

export function Results({ reply, asOf, sample, turnPrefix = '' }: Props) {
  const [openCitation, setOpenCitation] = useState<string | null>(null)
  const sheet = useRef<HTMLElement>(null)

  function showSource(citation: string) {
    setOpenCitation(citation)
    requestAnimationFrame(() =>
      document
        .getElementById(sourceId(citation, turnPrefix))
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
    )
  }

  if (reply.kind !== 'question') {
    return (
      <motion.section className="results" variants={list} initial="hidden" animate="show">
        <motion.div variants={rise} className="card answer">
          <p className="explanation">{reply.explanation}</p>
        </motion.div>
        {!sample && reply.trace_id && (
          <FeedbackBar key={reply.trace_id} traceId={reply.trace_id} />
        )}
      </motion.section>
    )
  }

  const order = footnoteOrder(
    reply.explanation,
    reply.provisions.map((p) => p.citation),
  )
  const noteFor = (citation: string) => {
    const index = order.indexOf(citation)
    return index === -1 ? null : index + 1
  }
  const deadline = headlineDeadline(reply.findings, asOf)
  const dated = reply.findings.filter((f) => f.opens || f.closes)
  const hasCalendarDates = calendarEvents(reply, asOf).length > 0
  const facts = Object.entries(reply.facts).filter(
    ([, value]) => value !== null && !(Array.isArray(value) && value.length === 0),
  )

  return (
    <motion.section className="results" variants={list} initial="hidden" animate="show">
      {sample && (
        <motion.p variants={rise} className="sample-banner">
          <Icon name="play" />
          Recorded answer from the live pipeline, replayed. Dates are as of {formatDate(asOf)}.
        </motion.p>
      )}

      <motion.div variants={rise} className="card answer">
        <div className="answer-top">
          <p className="asked label">You asked</p>
          {/* One toolbar for everything you can take away from this answer. On phones the row
              drops under "You asked" and each action keeps its icon and a one word label. */}
          <div className="answer-actions" role="group" aria-label="Save or share this answer">
            <button
              type="button"
              className="btn btn-secondary btn-small answer-pdf"
              aria-label="Download PDF"
              onClick={() => sheet.current && printSheet(sheet.current)}
            >
              <DownloadIcon />
              <span>
                <span className="act-long">Download </span>PDF
              </span>
            </button>
            {/* A recorded answer's dates are not the visitor's, so only the PDF is offered there. */}
            {!sample && hasCalendarDates && <AddToCalendar reply={reply} asOf={asOf} />}
            {!sample && <ShareButton reply={reply} asOf={asOf} />}
          </div>
        </div>
        <h2 className="question">{reply.question}</h2>
        {reply.explanation !== null ? (
          <p className="explanation">
            {glueNotes(explanationParts(reply.explanation, order)).map((chunk, i) => (
              <span key={i} className={chunk.note ? 'fn-glue' : undefined}>
                {chunk.text}
                {chunk.note &&
                  (chunk.note.n !== null ? (
                    <sup className="fn">
                      <button
                        type="button"
                        className="fn-btn mono"
                        aria-label={`Source ${chunk.note.n}, ${chunk.note.citation}`}
                        onClick={() => showSource(chunk.note!.citation)}
                      >
                        {chunk.note.n}
                      </button>
                    </sup>
                  ) : (
                    <sup className="fn fn-plain mono">{shortCitation(chunk.note.citation)}</sup>
                  ))}
              </span>
            ))}
          </p>
        ) : (
          <div className="withheld">
            <strong>Explanation withheld.</strong> The written answer was hidden because it{' '}
            {reply.withheld_reason}. The dates below come from the rules engine and are still
            reliable.
          </div>
        )}
        {reply.rerank_failed && (
          <p className="muted small">Ranking failed, so sources are shown in search order.</p>
        )}
      </motion.div>

      {deadline && (
        <BoardingPass
          finding={deadline}
          asOf={asOf}
          note={noteFor(deadline.citation)}
          titleId={`${turnPrefix}pass-title`}
          onCite={showSource}
        />
      )}

      {dated.length > 0 && (
        <motion.div variants={rise} className="card">
          <div className="card-head">
            <h3 className="card-title">Your timeline</h3>
            <span className="label">As of {formatDate(asOf)}</span>
          </div>
          <Timeline findings={dated} asOf={asOf} />
        </motion.div>
      )}

      {reply.findings.length > 0 && (
        <motion.div variants={rise}>
          <h3 className="section-title">What the rules say for you</h3>
          <motion.ul className="findings" variants={list}>
            {reply.findings.map((finding) => (
              <FindingCard
                key={`${finding.rule}-${finding.citation}`}
                finding={finding}
                note={noteFor(finding.citation)}
                onCite={showSource}
                asOf={asOf}
                remind={!sample}
              />
            ))}
          </motion.ul>
        </motion.div>
      )}

      <motion.div variants={rise}>
        <ChecklistsForAnswer findings={reply.findings} />
      </motion.div>

      <motion.div variants={rise} className="split">
        <div className="card">
          <h3 className="card-title">What I understood</h3>
          {facts.length === 0 ? (
            <p className="muted">No dates or facts were found in your message.</p>
          ) : (
            <dl className="facts">
              {facts.map(([name, value]) => (
                <div key={name}>
                  <dt>{factLabel(name)}</dt>
                  <dd>{formatValue(value)}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        {reply.missing.length > 0 && (
          <div className="card">
            <h3 className="card-title">Tell me these to compute more</h3>
            <ul className="missing">
              {reply.missing.map((name) => (
                <li key={name}>{factLabel(name)}</li>
              ))}
            </ul>
          </div>
        )}
      </motion.div>

      {reply.out_of_scope.length > 0 && (
        <motion.div variants={rise} className="card notice warn">
          <h3>Outside what Niyam covers</h3>
          <p>{reply.out_of_scope.join(', ')}.</p>
          <p className="muted">{reply.not_covered}</p>
        </motion.div>
      )}

      <motion.div variants={rise}>
        <Sources
          provisions={reply.provisions}
          order={order}
          open={openCitation}
          onToggle={(c) => setOpenCitation((prev) => (prev === c ? null : c))}
          idFor={(citation) => sourceId(citation, turnPrefix)}
        />
      </motion.div>

      {!sample && reply.trace_id && (
        <FeedbackBar key={reply.trace_id} traceId={reply.trace_id} />
      )}

      <motion.p variants={rise} className="disclaimer">
        {reply.disclaimer}
      </motion.p>

      <PrintSheet ref={sheet} reply={reply} asOf={asOf} sample={sample} />
    </motion.section>
  )
}

/** A tray with an arrow dropping into it, drawn on the 16 unit icon grid. */
type Part = ReturnType<typeof explanationParts>[number]
type NotePart = Extract<Part, { kind: 'note' }>

/**
 * Glues each footnote marker to the word before it (inside one nowrap span), so a marker can never
 * wrap onto a line of its own or leave a gap before the next punctuation mark.
 */
function glueNotes(parts: Part[]): { text: string; note: NotePart | null }[] {
  const chunks: { text: string; note: NotePart | null }[] = []
  for (const part of parts) {
    if (part.kind === 'text') {
      chunks.push({ text: part.text, note: null })
      continue
    }
    const prev = chunks[chunks.length - 1]
    if (prev && prev.note === null) {
      const cut = prev.text.lastIndexOf(' ') + 1
      const word = prev.text.slice(cut)
      prev.text = prev.text.slice(0, cut)
      chunks.push({ text: word, note: part })
    } else {
      chunks.push({ text: '', note: part })
    }
  }
  return chunks
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 16 16" className="icon" aria-hidden="true" focusable="false">
      <path
        d="M8 2.5v7.5M4.8 7l3.2 3.2L11.2 7M2.5 11v2.5h11V11"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * The headline deadline as a boarding pass: the rule is the flight, the date is printed large,
 * the paragraph that sets it sits where the gate would be, and a DEADLINE stamp presses on.
 */
function BoardingPass({
  finding,
  asOf,
  note,
  titleId,
  onCite,
}: {
  finding: Finding & { closes: string }
  asOf: string
  note: number | null
  titleId: string
  onCite: (citation: string) => void
}) {
  const status = STATUS_INFO[finding.status]
  return (
    <motion.section variants={rise} className="card pass" aria-labelledby={titleId}>
      <div className="pass-main">
        <div className="pass-top">
          <h3 id={titleId} className="label pass-kicker">
            Next deadline
          </h3>
          <span className="pass-chips">
            <Countdown closes={finding.closes} asOf={asOf} />
            <span className={`pill tone-${status.tone}`}>{status.label}</span>
          </span>
        </div>
        <p className="pass-rule">{ruleTitle(finding.rule)}</p>
        <p className="pass-date">{formatDate(finding.closes)}</p>
        <div className="pass-route" aria-hidden="true">
          <span className="mono">{formatDate(asOf)}</span>
          <span className="pass-route-line">
            <motion.span
              className="pass-route-plane"
              initial={{ x: -10, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.25, ease: EASE }}
            >
              <Icon name="plane" />
            </motion.span>
          </span>
          <span className="mono">{formatDate(finding.closes)}</span>
        </div>
        <dl className="pass-fields">
          <div>
            <dt>As of</dt>
            <dd>{formatDate(asOf)}</dd>
          </div>
          {finding.opens && (
            <div>
              <dt>Opens</dt>
              <dd>{formatDate(finding.opens)}</dd>
            </div>
          )}
        </dl>
      </div>
      <div className="pass-stub">
        <span className="label">Gate</span>
        <button
          type="button"
          className="pass-gate mono"
          aria-label={`Open source${note !== null ? ` ${note}` : ''}, ${finding.citation}`}
          onClick={() => onCite(finding.citation)}
        >
          {shortCitation(finding.citation)}
        </button>
        <motion.div
          className="pass-stamp"
          aria-hidden="true"
          initial={{ scale: 1.15, opacity: 0, rotate: -9 }}
          animate={{ scale: 1, opacity: 1, rotate: -9 }}
          transition={{ duration: 0.16, delay: 0.38, ease: 'easeOut' }}
        >
          <span className="pass-stamp-word">Deadline</span>
          <span className="pass-stamp-date">{formatDate(finding.closes)}</span>
        </motion.div>
        <span className="pass-code" aria-hidden="true">
          {Array.from({ length: PASS_DAYS }, (_, i) => (
            <i key={i} className={i === PASS_DAYS - 1 ? 'is-deadline' : undefined} />
          ))}
        </span>
      </div>
    </motion.section>
  )
}

function FeedbackBar({ traceId }: { traceId: string }) {
  const [choice, setChoice] = useState<'helpful' | 'not_helpful' | null>(null)
  const [note, setNote] = useState('')
  const [noteSent, setNoteSent] = useState(false)
  const [sending, setSending] = useState(false)

  async function vote(helpful: boolean) {
    if (sending) return
    setSending(true)
    setChoice(helpful ? 'helpful' : 'not_helpful')
    await sendFeedback(traceId, helpful)
    setSending(false)
  }

  async function submitNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending || !note.trim()) return
    setSending(true)
    await sendFeedback(traceId, false, note)
    setNoteSent(true)
    setSending(false)
  }

  return (
    <motion.div variants={rise} className="card feedback-bar">
      <div className="feedback-row">
        <span className="feedback-prompt">Was this answer helpful?</span>
        <div className="feedback-actions">
          <button
            type="button"
            className={`chip${choice === 'helpful' ? ' active-good' : ''}`}
            disabled={sending}
            aria-pressed={choice === 'helpful'}
            onClick={() => void vote(true)}
          >
            Helpful
          </button>
          <button
            type="button"
            className={`chip${choice === 'not_helpful' ? ' active-bad' : ''}`}
            disabled={sending}
            aria-pressed={choice === 'not_helpful'}
            onClick={() => void vote(false)}
          >
            Not helpful
          </button>
        </div>
      </div>
      {choice === 'helpful' && (
        <p className="muted small feedback-status">Thanks, recorded for quality review.</p>
      )}
      {choice === 'not_helpful' && !noteSent && (
        <form className="feedback-note" onSubmit={(e) => void submitNote(e)}>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
            placeholder="What was wrong or missing? (optional)"
            aria-label="What was wrong or missing?"
          />
          <button type="submit" className="chip" disabled={sending || !note.trim()}>
            Send note
          </button>
        </form>
      )}
      {choice === 'not_helpful' && noteSent && (
        <p className="muted small feedback-status">Thanks, your note is recorded for quality review.</p>
      )}
    </motion.div>
  )
}

function FindingCard({
  finding,
  note,
  onCite,
  asOf,
  remind,
}: {
  finding: Finding
  note: number | null
  onCite: (c: string) => void
  asOf: string
  remind: boolean
}) {
  const status = STATUS_INFO[finding.status]
  return (
    <motion.li className="card finding" variants={rise}>
      <div className="finding-head">
        <h4>{ruleTitle(finding.rule)}</h4>
        <span className="finding-chips">
          <span className={`pill tone-${status.tone}`}>{status.label}</span>
          <Countdown closes={finding.closes} asOf={asOf} opens={finding.opens} />
        </span>
      </div>
      <p>{formatDatesInText(finding.summary)}</p>
      {finding.assumptions.length > 0 && (
        <details className="assumptions">
          <summary>
            {finding.assumptions.length} assumption{finding.assumptions.length === 1 ? '' : 's'}{' '}
            where the regulation is silent
          </summary>
          <ul>
            {finding.assumptions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </details>
      )}
      <div className="finding-actions">
        <button type="button" className="cite mono" onClick={() => onCite(finding.citation)}>
          {note !== null && <span className="cite-num">[{note}]</span>}
          {shortCitation(finding.citation)}
        </button>
        {remind && <RemindMe finding={finding} asOf={asOf} />}
      </div>
    </motion.li>
  )
}

function sourceId(citation: string, prefix: string): string {
  return `${prefix}src-${citation.replace(/[^a-zA-Z0-9]+/g, '-')}`
}
