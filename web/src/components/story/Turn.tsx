/**
 * Turn: story beat 3. The loose squares from beat 2 settle into the recorded answer's real
 * timeline as the section scrolls into view: chaos turning into order is the whole product.
 * One square is one week. Data: dated findings and as_of of the recorded reply (lib/storyData).
 * Props: none.
 *
 * The squares settle in one quick eased transition (420 ms each, 8 ms apart along a row, 50 ms
 * between rows) the first time the timeline scrolls into view; only the dated squares move, on
 * the compositor. The "asked" line draws in after them, so the eye lands on today last.
 */
import { useInView, useReducedMotion } from 'motion/react'
import { useRef } from 'react'

import { DEMO_AS_OF } from '../../lib/demo'
import { formatDate, ruleTitle, STATUS_INFO, toDate } from '../../lib/format'
import { RECORDED } from '../../lib/storyData'
import { BeatHead } from './Chapter'

const WEEK = 7 * 86_400_000
const dated = RECORDED.findings.filter((f) => f.opens || f.closes)
const allDates = [DEMO_AS_OF, ...dated.flatMap((f) => [f.opens, f.closes])].filter((d): d is string => d !== null)
const first = Math.min(...allDates.map((d) => toDate(d).getTime())) - WEEK
const last = Math.max(...allDates.map((d) => toDate(d).getTime())) + WEEK
const weeks = Math.ceil((last - first) / WEEK)
const weekOf = (iso: string) => Math.floor((toDate(iso).getTime() - first) / WEEK)
const todayWeek = weekOf(DEMO_AS_OF)

// Deterministic scatter: the same "loose" picture on every load, no Math.random.
function scatter(row: number, col: number) {
  const seed = (row * 131 + col * 71) % 97
  return { dx: ((seed % 19) - 9) * 7, dy: ((seed % 13) - 6) * 8, r: ((seed % 7) - 3) * 12 }
}

const rows = dated.map((finding) => {
  const from = finding.opens ? weekOf(finding.opens) : null
  const to = finding.closes ? weekOf(finding.closes) : null
  const lo = from ?? to ?? 0
  const hi = to ?? from ?? 0
  const label =
    finding.opens && finding.closes
      ? `${formatDate(finding.opens)} to ${formatDate(finding.closes)}`
      : finding.closes
        ? `by ${formatDate(finding.closes)}`
        : `from ${formatDate(finding.opens ?? '')}`
  const status = STATUS_INFO[finding.status]
  return { finding, lo, hi, label, tone: status.tone, statusLabel: status.label }
})

export function Turn() {
  const reduce = useReducedMotion()
  const gridRef = useRef<HTMLDivElement>(null)
  const settled = useInView(gridRef, { once: true, amount: 0.45 })

  return (
    <section className="beat beat-turn" aria-labelledby="turn-title">
      <div className="wrap">
        <BeatHead
          n={3}
          chapter="The turn"
          id="turn-title"
          title="Niyam puts every date on one line."
          lede="The same recorded answer, drawn to scale. One square is one week; the dashed line is the day the question was asked."
        />

        <div
          ref={gridRef}
          className={`weeks${settled || reduce ? ' is-settled' : ''}`}
          style={{ ['--weeks' as string]: weeks }}
        >
          <div className="weeks-legend" aria-hidden="true">
            <span className="weeks-key">
              <i className="wk on tone-info" /> One week
            </span>
            <span className="weeks-key">
              <i className="weeks-key-line" /> Asked {formatDate(DEMO_AS_OF)}
            </span>
          </div>
          {rows.map(({ finding, lo, hi, label, tone, statusLabel }, r) => (
            <div key={finding.rule} className="weeks-row" style={{ ['--row' as string]: r }}>
              <div className="weeks-head">
                <span className="weeks-title">{ruleTitle(finding.rule)}</span>
                <span className="weeks-meta">
                  <span className="weeks-date mono">{label}</span>
                  <span className={`pill tone-${tone}`}>{statusLabel}</span>
                </span>
              </div>
              <div className="weeks-lane" role="img" aria-label={`${ruleTitle(finding.rule)}: ${label}`}>
                {Array.from({ length: weeks }, (_, c) => {
                  const on = c >= lo && c <= hi
                  if (!on) return <i key={c} className="wk" />
                  const s = scatter(r, c)
                  return (
                    <i
                      key={c}
                      className={`wk on tone-${tone}`}
                      style={{
                        ['--dx' as string]: `${s.dx}px`,
                        ['--dy' as string]: `${s.dy}px`,
                        ['--r' as string]: `${s.r}deg`,
                        ['--d' as string]: `${Math.min(c - lo, 24) * 8 + r * 50}ms`,
                      }}
                    />
                  )
                })}
                <span className="weeks-today" style={{ ['--at' as string]: todayWeek }} aria-hidden="true" />
              </div>
            </div>
          ))}
          <div className="weeks-axis mono" aria-hidden="true">
            <span>{formatDate(new Date(first).toISOString().slice(0, 10))}</span>
            <span>{formatDate(new Date(last).toISOString().slice(0, 10))}</span>
          </div>
        </div>
      </div>
    </section>
  )
}
