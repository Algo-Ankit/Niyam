import { motion, type Variants } from 'motion/react'
import { useState } from 'react'

import { sendFeedback } from '../lib/api'
import {
  STATUS_INFO,
  factLabel,
  formatDate,
  formatValue,
  ruleTitle,
  shortCitation,
  splitCitations,
} from '../lib/format'
import type { Finding, Reply } from '../lib/types'
import { Icon } from './Icon'
import { Sources } from './Sources'
import { Timeline } from './Timeline'

const rise: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.2, 0.8, 0.2, 1] } },
}
const list: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } }

interface Props {
  reply: Reply
  asOf: string
  sample: boolean
  turnPrefix?: string
}

export function Results({ reply, asOf, sample, turnPrefix = '' }: Props) {
  const [openCitation, setOpenCitation] = useState<string | null>(null)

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

  const dated = reply.findings.filter((f) => f.opens || f.closes)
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
        <p className="asked label">You asked</p>
        <h2 className="question">{reply.question}</h2>
        {reply.explanation !== null ? (
          <p className="explanation">
            {splitCitations(reply.explanation).map((part, i) =>
              part.citation ? (
                <button key={i} className="cite mono" onClick={() => showSource(part.text)}>
                  {shortCitation(part.text)}
                </button>
              ) : (
                <span key={i}>{part.text}</span>
              ),
            )}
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
                onCite={showSource}
              />
            ))}
          </motion.ul>
        </motion.div>
      )}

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

function FindingCard({ finding, onCite }: { finding: Finding; onCite: (c: string) => void }) {
  const status = STATUS_INFO[finding.status]
  return (
    <motion.li className={`card finding tone-${status.tone}`} variants={rise} layout>
      <div className="finding-head">
        <h4>{ruleTitle(finding.rule)}</h4>
        <span className={`pill tone-${status.tone}`}>{status.label}</span>
      </div>
      <p>{finding.summary}</p>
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
      <button className="cite mono" onClick={() => onCite(finding.citation)}>
        {shortCitation(finding.citation)}
      </button>
    </motion.li>
  )
}

function sourceId(citation: string, prefix: string): string {
  return `${prefix}src-${citation.replace(/[^a-zA-Z0-9]+/g, '-')}`
}
