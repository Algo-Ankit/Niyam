/**
 * PrintSheet: the print-only document for one answer, what "Download PDF" saves. Hidden on screen;
 * print.css shows only the chosen sheet (see printing.ts). Reads top to bottom like a letter from
 * the product: brand header, the work record cover, a deadlines table, a static timeline, the
 * explanation with dates written out and numbered footnotes, every source quoted in full, and a
 * "Not legal advice" line repeated at the foot of every page. All text is real, selectable text.
 * Story beat: none (printed document).
 * Props: `reply` (a question reply), `asOf` (YYYY-MM-DD), `sample` for the recorded answer,
 * `isDefault` marks the sheet that prints when none was chosen, `ref` reaches the article.
 */
import type { Ref } from 'react'

import {
  STATUS_INFO,
  explanationParts,
  factLabel,
  footnoteOrder,
  formatDate,
  formatDatesInText,
  headlineDeadline,
  localToday,
  ruleTitle,
  shortCitation,
} from '../../lib/format'
import type { Finding, Reply } from '../../lib/types'
import { Mark, Wordmark } from '../Icon'
import { describeWindow, timelineScale } from '../Timeline'
import { usePrintFallback } from './printing'
import { WorkRecord } from './WorkRecord'
import '../../styles/print.css'

interface Props {
  reply: Reply
  asOf: string
  sample: boolean
  isDefault?: boolean
  ref?: Ref<HTMLElement>
}

export function PrintSheet({ reply, asOf, sample, isDefault = false, ref }: Props) {
  usePrintFallback()
  const order = footnoteOrder(reply.explanation, reply.provisions.map((p) => p.citation))
  const byCitation = new Map(reply.provisions.map((p) => [p.citation, p]))
  const sources = order.flatMap((citation) => byCitation.get(citation) ?? [])
  const noteFor = (citation: string) => {
    const index = order.indexOf(citation)
    return index === -1 ? null : index + 1
  }
  const deadline = headlineDeadline(reply.findings, asOf)
  const dated = reply.findings.filter((f) => f.opens || f.closes)
  const stem =
    reply.facts.on_stem_extension === true ||
    reply.facts.stem_degree === true ||
    reply.findings.some((f) => f.rule.startsWith('stem_'))

  return (
    <article
      ref={ref}
      className="print-sheet"
      data-print-default={isDefault ? '' : undefined}
    >
      <table className="ps-frame">
        <tbody>
          <tr>
            <td>
              <header className="ps-head">
                <span className="ps-brand">
                  <Mark size={22} />
                  <Wordmark height={18} />
                </span>
                <span className="ps-generated">Generated {formatDate(localToday())}</span>
              </header>

              <div className="ps-title-block">
                <h1 className="ps-title">F-1 work deadlines</h1>
                <p className="ps-question">
                  <span className="ps-label">You asked</span>
                  {reply.question}
                </p>
                <p className="ps-asof">
                  Dates computed as of {formatDate(asOf)}
                  {sample ? '. Recorded answer from the live pipeline.' : '.'}
                </p>
              </div>

              <WorkRecord facts={reply.facts} asOf={asOf} deadline={deadline} stem={stem} />

              {reply.findings.length > 0 && (
                <section className="ps-section">
                  <h2 className="ps-h2">Deadlines</h2>
                  <table className="ps-table">
                    <thead>
                      <tr>
                        <th scope="col">Rule</th>
                        <th scope="col">Date</th>
                        <th scope="col">Status</th>
                        <th scope="col">Citation</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reply.findings.map((finding) => (
                        <FindingRow
                          key={`${finding.rule}-${finding.citation}`}
                          finding={finding}
                          note={noteFor(finding.citation)}
                        />
                      ))}
                    </tbody>
                  </table>
                </section>
              )}

              {dated.length > 0 && (
                <section className="ps-section ps-keep">
                  <h2 className="ps-h2">Timeline</h2>
                  <PrintTimeline findings={dated} asOf={asOf} />
                </section>
              )}

              <section className="ps-section">
                <h2 className="ps-h2">Explanation</h2>
                {reply.explanation !== null ? (
                  <p className="ps-explanation">
                    {explanationParts(reply.explanation, order).map((part, i) =>
                      part.kind === 'text' ? (
                        <span key={i}>{part.text}</span>
                      ) : (
                        <sup key={i} className="ps-fn">
                          {part.n !== null ? `[${part.n}]` : `[${shortCitation(part.citation)}]`}
                        </sup>
                      ),
                    )}
                  </p>
                ) : (
                  <p className="ps-withheld">
                    Explanation withheld. The written answer was hidden because it{' '}
                    {reply.withheld_reason}. The dates above come from the rules engine.
                  </p>
                )}
              </section>

              {reply.missing.length > 0 && (
                <section className="ps-section ps-keep">
                  <h2 className="ps-h2">Tell Niyam these to compute more</h2>
                  <p className="ps-plain">{reply.missing.map(factLabel).join(', ')}.</p>
                </section>
              )}

              {reply.out_of_scope.length > 0 && (
                <section className="ps-section ps-keep">
                  <h2 className="ps-h2">Outside what Niyam covers</h2>
                  <p className="ps-plain">{reply.out_of_scope.join(', ')}.</p>
                  <p className="ps-plain ps-muted">{reply.not_covered}</p>
                </section>
              )}

              {sources.length > 0 && (
                <section className="ps-section">
                  <h2 className="ps-h2">Sources from 8 CFR 214.2(f)</h2>
                  <ol className="ps-sources">
                    {sources.map((p, i) => (
                      <li key={p.citation} className="ps-source">
                        <p className="ps-source-head">
                          <span className="ps-source-num">[{i + 1}]</span>
                          <span className="ps-source-cite">{p.citation}</span>
                        </p>
                        <p className="ps-source-path">{p.headings.slice(1).join(' / ')}</p>
                        <blockquote className="ps-source-body">{p.body}</blockquote>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              <p className="ps-disclaimer">{reply.disclaimer}</p>
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td>
              <div className="ps-foot-space" />
            </td>
          </tr>
        </tfoot>
      </table>
      <footer className="ps-page-foot">
        <span>Not legal advice. Confirm with your DSO.</span>
        <span>Niyam work record. Not an official document.</span>
      </footer>
    </article>
  )
}

function FindingRow({ finding, note }: { finding: Finding; note: number | null }) {
  const status = STATUS_INFO[finding.status]
  return (
    <tr>
      <td>
        <strong>{ruleTitle(finding.rule)}</strong>
        <span className="ps-row-summary">{formatDatesInText(finding.summary)}</span>
      </td>
      <td className="ps-nowrap">
        {finding.opens || finding.closes ? describeWindow(finding) : 'No date'}
      </td>
      <td className="ps-nowrap">
        <span className={`ps-status tone-${status.tone}`}>{status.label}</span>
      </td>
      <td className="ps-cite">
        {shortCitation(finding.citation)}
        {note !== null && <sup className="ps-fn">[{note}]</sup>}
      </td>
    </tr>
  )
}

/** A still timeline: the same axis as the screen version, drawn with plain boxes. */
function PrintTimeline({ findings, asOf }: { findings: Finding[]; asOf: string }) {
  const { at, startLabel, endLabel } = timelineScale(findings, asOf)
  return (
    <div className="ps-tl">
      <div className="ps-tl-axis">
        <span>{startLabel}</span>
        <span>{endLabel}</span>
      </div>
      <div className="ps-tl-body">
        <span className="ps-tl-today" style={{ left: `${at(asOf)}%` }}>
          <span>Today, {formatDate(asOf)}</span>
        </span>
        {findings.map((finding, i) => {
          const tone = STATUS_INFO[finding.status].tone
          const from = finding.opens ? at(finding.opens) : null
          const to = finding.closes ? at(finding.closes) : null
          return (
            <div key={`${finding.rule}-${i}`} className="ps-tl-row">
              <span className="ps-tl-label">{ruleTitle(finding.rule)}</span>
              <span className="ps-tl-date">{describeWindow(finding)}</span>
              <span className="ps-tl-lane">
                {from !== null && to !== null ? (
                  <span
                    className={`ps-tl-bar tone-${tone}`}
                    style={{ left: `${from}%`, width: `${Math.max(to - from, 0.8)}%` }}
                  />
                ) : (
                  <span
                    className={`ps-tl-dot tone-${tone}`}
                    style={{ left: `${(to ?? from) ?? 0}%` }}
                  />
                )}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
