/**
 * Timeline: each dated finding on one shared date axis, with a marker for the answer's "today".
 * Bars grow from their start date and deadlines land as single day squares (transform only).
 * Story beat: none (answer flow). Props: `findings` with at least one of opens or closes, and
 * `asOf` (YYYY-MM-DD). Also exports `timelineScale`, the same axis math for the printed answer.
 */
import { motion } from 'motion/react'

import { STATUS_INFO, formatDate, ruleTitle, toDate } from '../lib/format'
import type { Finding } from '../lib/types'

const DAY = 86_400_000
const EASE = [0.2, 0.8, 0.2, 1] as const

export interface TimelineScale {
  /** Percent across the axis for a YYYY-MM-DD date. */
  at: (iso: string) => number
  startLabel: string
  endLabel: string
}

/** One axis for every finding plus the as-of date, padded by a week or 6% of the span. */
export function timelineScale(findings: Finding[], asOf: string): TimelineScale {
  const dates = [asOf, ...findings.flatMap((f) => [f.opens, f.closes])].filter(
    (d): d is string => d !== null,
  )
  const times = dates.map((d) => toDate(d).getTime())
  const pad = Math.max(7 * DAY, (Math.max(...times) - Math.min(...times)) * 0.06)
  const start = Math.min(...times) - pad
  const span = Math.max(...times) + pad - start
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)
  return {
    at: (d) => ((toDate(d).getTime() - start) / span) * 100,
    startLabel: formatDate(iso(start)),
    endLabel: formatDate(iso(start + span)),
  }
}

export function describeWindow(finding: Finding): string {
  if (finding.opens && finding.closes)
    return `${formatDate(finding.opens)} to ${formatDate(finding.closes)}`
  if (finding.closes) return `by ${formatDate(finding.closes)}`
  return `from ${formatDate(finding.opens ?? '')}`
}

export function Timeline({ findings, asOf }: { findings: Finding[]; asOf: string }) {
  const { at, startLabel, endLabel } = timelineScale(findings, asOf)
  const today = at(asOf)

  return (
    <div className="timeline">
      <div className="tl-axis" aria-hidden="true">
        <span style={{ left: '0%' }}>{startLabel}</span>
        <span style={{ left: '100%' }}>{endLabel}</span>
      </div>
      <div className="tl-body">
        <motion.div
          className="tl-today"
          style={{ left: `${today}%` }}
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ duration: 0.32, delay: 0.1, ease: EASE }}
          aria-hidden="true"
        >
          <span className="label">Today</span>
        </motion.div>
        <ul className="tl-rows">
          {findings.map((finding, i) => {
            const tone = STATUS_INFO[finding.status].tone
            const from = finding.opens ? at(finding.opens) : null
            const to = finding.closes ? at(finding.closes) : null
            const label = describeWindow(finding)
            return (
              <li key={`${finding.rule}-${i}`} className="tl-row">
                <div className="tl-row-head">
                  <span className="tl-label">{ruleTitle(finding.rule)}</span>
                  <span className="tl-date">{label}</span>
                </div>
                <div className="tl-lane" role="img" aria-label={label} title={label}>
                  {from !== null && to !== null ? (
                    <motion.div
                      className={`tl-bar tone-${tone}`}
                      style={{ left: `${from}%`, width: `${Math.max(to - from, 0.8)}%` }}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.42, delay: 0.14 + i * 0.05, ease: EASE }}
                    />
                  ) : (
                    <motion.div
                      className={`tl-dot tone-${tone}`}
                      style={{ left: `${(to ?? from) ?? 0}%` }}
                      initial={{ scale: 1.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.18, delay: 0.2 + i * 0.05, ease: EASE }}
                    />
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
