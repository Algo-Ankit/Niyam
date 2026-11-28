/**
 * Turn: story beat 3. The loose squares from beat 2 settle into the recorded answer's real
 * timeline as the section scrolls into view: chaos turning into order is the whole product.
 * One square is one week. Data: dated findings and as_of of the recorded reply (lib/storyData).
 *
 * The squares settle in one eased transition the first time the timeline scrolls into view,
 * staggered left to right; only the twenty or so dated squares move, on the compositor.
 */
import { useInView, useReducedMotion } from 'motion/react'
import { useRef } from 'react'

import { DEMO_AS_OF } from '../../lib/demo'
import { formatDate, ruleTitle, STATUS_INFO, toDate } from '../../lib/format'
import { RECORDED } from '../../lib/storyData'
import { Chapter } from './Chapter'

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
  return { dx: ((seed % 19) - 9) * 22, dy: ((seed % 13) - 6) * 26, r: ((seed % 7) - 3) * 14 }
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
  return { finding, lo, hi, label, tone: STATUS_INFO[finding.status].tone }
})

export function Turn() {
  const reduce = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const settled = useInView(gridRef, { once: true, amount: 0.45 })

  return (
    <section ref={sectionRef} className="beat beat-turn" aria-labelledby="turn-title">
      <div className="wrap">
        <div className="beat-head">
          <Chapter n={3}>The turn</Chapter>
          <h2 id="turn-title" className="display beat-title">
            Niyam puts every date on one line.
          </h2>
          <p className="beat-lede">
            The same recorded answer, drawn to scale. One square is one week; the dashed line is the
            day the question was asked.
          </p>
        </div>

        <div
          ref={gridRef}
          className={`weeks${settled || reduce ? ' is-settled' : ''}`}
          style={{ ['--weeks' as string]: weeks }}
        >
          {rows.map(({ finding, lo, hi, label, tone }, r) => (
            <div key={finding.rule} className="weeks-row">
              <div className="weeks-head">
                <span className="weeks-title">{ruleTitle(finding.rule)}</span>
                <span className="weeks-date mono">{label}</span>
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
                      style={{ ['--dx' as string]: `${s.dx}px`, ['--dy' as string]: `${s.dy}px`, ['--r' as string]: `${s.r}deg`, ['--d' as string]: `${c * 14}ms` }}
                    />
                  )
                })}
                <span className="weeks-today" style={{ ['--at' as string]: todayWeek }} aria-hidden="true" />
              </div>
            </div>
          ))}
          <div className="weeks-axis mono" aria-hidden="true">
            <span>{formatDate(new Date(first).toISOString().slice(0, 10))}</span>
            <span>Asked {formatDate(DEMO_AS_OF)}</span>
            <span>{formatDate(new Date(last).toISOString().slice(0, 10))}</span>
          </div>
        </div>
      </div>
    </section>
  )
}
