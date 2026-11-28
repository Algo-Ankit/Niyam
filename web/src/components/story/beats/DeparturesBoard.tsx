/**
 * DeparturesBoard: the recorded answer's dated findings laid out like an airport departures
 * board: date, rule, paragraph and status, one row per finding. When the board first scrolls
 * into view every character tile flips down once (rotateX, 180 ms each), rows and columns 40 ms
 * apart and characters 12 ms apart, so the whole board settles in under a second. Under
 * reduced motion the tiles are simply shown.
 * Story beat: 5 (Measured).
 * Props: none. Data: dated findings of RECORDED (lib/storyData), DEMO_AS_OF; every value is
 * read from the recorded reply, nothing is written for the board.
 *
 * The tiles are hidden from assistive technology; each cell carries the plain text beside them,
 * so a screen reader reads a normal table.
 */
import type { CSSProperties } from 'react'

import { DEMO_AS_OF } from '../../../lib/demo'
import { formatDate, ruleTitle, shortCitation, STATUS_INFO } from '../../../lib/format'
import { RECORDED } from '../../../lib/storyData'
import { useReveal } from '../Chapter'

const ROW_MS = 40
const COL_MS = 40
const CHAR_MS = 12

const ROWS = RECORDED.findings
  .filter((f) => f.opens || f.closes)
  .map((f) => {
    const when =
      f.opens && f.closes
        ? `${formatDate(f.opens)} to ${formatDate(f.closes)}`
        : f.closes
          ? `By ${formatDate(f.closes)}`
          : `From ${formatDate(f.opens ?? '')}`
    const status = STATUS_INFO[f.status]
    return {
      rule: f.rule,
      cells: [when, ruleTitle(f.rule), shortCitation(f.citation), status.label] as const,
      tone: status.tone,
    }
  })

const COLUMNS = ['Date', 'Rule', 'Paragraph', 'Status'] as const

/** Text as flip tiles, grouped by word so a long rule wraps between words, never inside one. */
function Flaps({ text, delay }: { text: string; delay: number }) {
  let index = 0
  return (
    <span className="flaps" aria-hidden="true">
      {text.split(' ').map((word, w) => (
        <span key={w} className="flap-word">
          {[...word].map((ch) => {
            const d = delay + Math.min(index++, 30) * CHAR_MS
            return (
              <i key={index} style={{ ['--d' as string]: `${d}ms` } as CSSProperties}>
                {ch}
              </i>
            )
          })}
        </span>
      ))}
    </span>
  )
}

export function DeparturesBoard() {
  const [ref, inView] = useReveal<HTMLDivElement>(0.35)
  return (
    <div ref={ref} className={`board${inView ? ' is-in' : ''}`}>
      <div className="board-head">
        <p className="board-title">
          <span className="board-dot" aria-hidden="true" />
          Recorded answer, dated findings
        </p>
        <p className="board-asof mono">Asked {formatDate(DEMO_AS_OF)}</p>
      </div>
      <table className="board-table">
        <caption className="sr-only">
          Dated findings of the recorded answer, asked {formatDate(DEMO_AS_OF)}
        </caption>
        <thead>
          <tr>
            {COLUMNS.map((c) => (
              <th key={c} scope="col" className={`col-${c.toLowerCase()}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row, r) => (
            <tr key={row.rule}>
              {row.cells.map((text, c) => {
                const column = COLUMNS[c] ?? ''
                const Cell = c === 1 ? 'th' : 'td'
                const tone = c === 3 ? ` tone-${row.tone}` : ''
                return (
                  <Cell
                    key={column}
                    scope={c === 1 ? 'row' : undefined}
                    className={`col-${column.toLowerCase()}${tone}`}
                  >
                    <span className="board-label" aria-hidden="true">
                      {column}
                    </span>
                    <Flaps text={text} delay={(r + c) * ROW_MS + c * COL_MS} />
                    <span className="sr-only">{text}</span>
                  </Cell>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
