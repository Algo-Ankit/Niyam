/**
 * LiveProof: story beat 5. Evidence instead of claims. Shows measured results, each with its
 * RESULTS.md entry (R14, R12) and the caveat the repo states for them, plus the regulation
 * snapshot date that GET /api/health returns (`snapshot`, null until it answers). The imperfect
 * in-scope correctness figure is shown on purpose: selective numbers would undercut the beat.
 * The activity strip follows LIVE_ACTIVITY_SOURCE (src/config.ts) and is off by default.
 * Props: `snapshot`, an ISO date or null.
 *
 * Each number counts up once with an ease out (900 ms, 60 ms apart), written straight to the DOM
 * from one rAF loop so React does not re-render per frame; its bar fills with a scaleX transform
 * to the same ratio. Below the numbers, the recorded answer's dated findings flip in on a
 * departures board (DeparturesBoard).
 */
import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, type CSSProperties } from 'react'

import { LIVE_ACTIVITY_SOURCE, REPO_URL } from '../../config'
import { formatDate } from '../../lib/format'
import { useLiveActivity } from '../../lib/liveActivity'
import { Icon } from '../Icon'
import { DeparturesBoard } from './beats/DeparturesBoard'
import { BeatHead, rv, useReveal } from './Chapter'

// Values copied from RESULTS.md, never computed here; the R number is shown beside each one.
const MEASURED = [
  { value: 40, of: 40, what: 'test scenarios kept to the right scope, in or out of what Niyam covers', ref: 'R14' },
  { value: 27, of: 30, what: 'in-scope answers judged correct by a second model, not yet calibrated against people', ref: 'R14' },
  { value: 35, of: 35, what: 'held out questions where the right paragraph ranked first', ref: 'R12' },
]

const COUNT_MS = 900
const STAGGER_MS = 60

function useCountUp(target: number, run: boolean, delay: number) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    // Writes to the text node React rendered, so React's own copy of it stays in the document.
    const node = ref.current?.firstChild
    if (!node) return
    if (reduce) {
      node.nodeValue = String(target)
      return
    }
    if (!run) return
    let frame = 0
    let start = 0
    const tick = (now: number) => {
      if (!start) start = now + delay
      const t = Math.min(1, Math.max(0, (now - start) / COUNT_MS))
      const eased = 1 - Math.pow(1 - t, 4)
      node.nodeValue = String(Math.round(eased * target))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [run, reduce, target, delay])
  return ref
}

function Measured({
  value,
  of,
  what,
  refId,
  run,
  index,
}: {
  value: number
  of: number
  what: string
  refId: string
  run: boolean
  index: number
}) {
  const reduce = useReducedMotion()
  const numberRef = useCountUp(value, run, index * STAGGER_MS)
  return (
    <li className="proof-stat rv" style={{ ...rv(index), ['--ratio' as string]: value / of } as CSSProperties}>
      <span className="proof-number" aria-hidden="true">
        <span ref={numberRef}>{reduce ? value : 0}</span>
        <span className="proof-of"> of {of}</span>
      </span>
      <span className="sr-only">
        {value} of {of}
      </span>
      <span className="proof-bar" aria-hidden="true">
        <span />
      </span>
      <span className="proof-what">{what}</span>
      <span className="label proof-ref">{refId} in RESULTS.md</span>
    </li>
  )
}

export function LiveProof({ snapshot }: { snapshot: string | null }) {
  const [ref, inView] = useReveal<HTMLDivElement>(0.3)
  const activity = useLiveActivity(LIVE_ACTIVITY_SOURCE, snapshot !== null)

  return (
    <section className="beat beat-proof-live" aria-labelledby="live-title">
      <div className="wrap">
        <BeatHead
          n={5}
          chapter="Measured"
          id="live-title"
          title="Measured, not promised."
          lede="Niyam is tested stage by stage. These are the results as recorded, misses included, each with its entry in the repository's results log."
        />

        <div ref={ref} className={`proof-grid reveal${inView ? ' is-in' : ''}`}>
          <ul className="proof-stats">
            {MEASURED.map((m, i) => (
              <Measured key={m.what} value={m.value} of={m.of} what={m.what} refId={m.ref} run={inView} index={i} />
            ))}
          </ul>

          <aside className="proof-side rv" style={rv(3)}>
            <div className="proof-side-item">
              <p className="label">Regulation text</p>
              {snapshot ? (
                <p className="proof-snapshot">
                  <span className="live-dot" aria-hidden="true" />
                  <span>
                    As of <strong className="mono">{formatDate(snapshot)}</strong>, read live from
                    the API
                  </span>
                </p>
              ) : (
                <p className="proof-snapshot">8 CFR 214.2(f), from the official eCFR text.</p>
              )}
            </div>
            <p className="small muted proof-caveat">
              Measured on test sets written by the builder; the answer judge is not yet calibrated
              against human labels.
            </p>
            <a className="proof-link" href={`${REPO_URL}/blob/main/docs/results.md`} target="_blank" rel="noopener noreferrer">
              Read the full results
              <Icon name="external" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </aside>
        </div>

        <DeparturesBoard />

        {activity && (
          <div className="activity card" aria-live="off">
            <div className="activity-head">
              <span className="label">{activity.demo ? 'Activity' : 'Service status'}</span>
              {activity.demo ? (
                <span className="demo-tag">Demo data</span>
              ) : (
                <span className="activity-live">
                  <span className="live-dot" aria-hidden="true" /> API answering
                </span>
              )}
            </div>
            {activity.counters.length > 0 && (
              <ul className="activity-counters">
                {activity.counters.map((c) => (
                  <li key={c.label}>
                    <span className="mono">{c.value}</span>
                    <span className="small muted">{c.label}</span>
                  </li>
                ))}
              </ul>
            )}
            {activity.events.length > 0 && (
              <ul className="activity-events">
                {activity.events.map((e) => (
                  <li key={e.id}>{e.text}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
