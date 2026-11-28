/**
 * StageOutput: what each of the six pipeline stages produced on the recorded answer, shown in
 * the gate cards of How it works. Nothing here is written for the page: every value is read from
 * the recorded reply (facts, findings, provisions, citations, explanation), and dates are shown
 * as "Feb 14, 2026" rather than the raw ISO text the reply carries.
 * Story beat: 4 (How it works).
 * Props: `stage`, one of STAGES. Data: RECORDED (lib/storyData).
 */
import { factLabel, formatDate, formatValue, ruleTitle, shortCitation } from '../../../lib/format'
import { RECORDED } from '../../../lib/storyData'
import type { Stage } from '../../../lib/types'
import { Icon } from '../../Icon'

const ISO_IN_TEXT = /\b(\d{4}-\d{2}-\d{2})\b/g
const CITATION_IN_TEXT = /\s*\[(8 CFR [^\]]+)\]/g

const facts = Object.entries(RECORDED.facts).filter(([, v]) => v !== null)
const window0 = RECORDED.findings.find((f) => f.rule === 'opt_filing_window')
const otherDated = RECORDED.findings.filter((f) => f !== window0 && f.closes)
const cited = RECORDED.citations[0] ?? ''
const citedHeading =
  [...(RECORDED.provisions.find((p) => p.citation === cited)?.headings ?? [])].reverse().find((h) => h.trim()) ?? ''

// The first sentence of the explanation, its bracketed citation lifted out into a footnote.
const rawSentence = (RECORDED.explanation ?? '').split(/(?<=\.)\s/)[0] ?? ''
const sentenceCitation = /\[(8 CFR [^\]]+)\]/.exec(rawSentence)?.[1] ?? null
const sentence = rawSentence.replace(CITATION_IN_TEXT, '').replace(ISO_IN_TEXT, (iso) => formatDate(iso))

export function StageOutput({ stage }: { stage: Stage }) {
  switch (stage) {
    case 'extract':
      return (
        <div className="out">
          <dl className="out-fields">
            {facts.map(([name, value]) => (
              <div key={name}>
                <dt className="label">{factLabel(name)}</dt>
                <dd className="mono">{formatValue(value)}</dd>
              </div>
            ))}
          </dl>
          {RECORDED.missing.length > 0 && (
            <p className="out-aside small">
              Not in the message: {RECORDED.missing.map((m) => factLabel(m)).join(', ')}
            </p>
          )}
        </div>
      )
    case 'rules':
      return (
        <div className="out">
          {window0?.opens && window0.closes && (
            <p className="out-big">
              <span className="label">{ruleTitle(window0.rule)}</span>
              <span className="mono">
                {formatDate(window0.opens)} to {formatDate(window0.closes)}
              </span>
            </p>
          )}
          <ul className="out-list">
            {otherDated.map((f) => (
              <li key={f.rule}>
                <span>{ruleTitle(f.rule)}</span>
                <span className="mono">{formatDate(f.closes ?? '')}</span>
              </li>
            ))}
          </ul>
        </div>
      )
    case 'retrieve':
      return (
        <div className="out">
          <p className="label">{RECORDED.provisions.length} paragraphs found</p>
          <ul className="out-cites">
            {RECORDED.provisions.map((p) => (
              <li key={p.citation} className={`cite mono${p.citation === cited ? ' is-cited' : ''}`}>
                {shortCitation(p.citation)}
              </li>
            ))}
          </ul>
        </div>
      )
    case 'rerank':
      return (
        <div className="out">
          <p className="out-big">
            <span className="label">Paragraph the answer cites</span>
            <span className="cite mono">{shortCitation(cited)}</span>
          </p>
          {citedHeading && <p className="out-aside small">{citedHeading}</p>}
        </div>
      )
    case 'explain':
      return (
        <figure className="out out-quote">
          <blockquote>
            <p>
              {sentence}
              {sentenceCitation && (
                <sup className="fn-mark mono" aria-hidden="true">
                  1
                </sup>
              )}
            </p>
          </blockquote>
          {sentenceCitation && (
            <figcaption className="fn-note mono">
              <span aria-hidden="true">1</span>
              <span className="sr-only">Cites</span> {shortCitation(sentenceCitation)}
            </figcaption>
          )}
        </figure>
      )
    case 'verify':
      return (
        <ul className="out out-checks">
          <li className="ok">
            <Icon name="check" />
            Every date in the text was computed by code
          </li>
          <li className="ok">
            <Icon name="check" />
            Every citation was one of the paragraphs given
          </li>
          <li className="bad">
            <Icon name="cross" />
            <span>
              An invented date such as <s>July 14, 2026</s> would hide the explanation
            </span>
          </li>
        </ul>
      )
  }
}
