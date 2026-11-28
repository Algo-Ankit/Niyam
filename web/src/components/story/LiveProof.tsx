/**
 * LiveProof: story beat 5. Evidence instead of claims. Shows measured results, each with its
 * RESULTS.md entry (R14, R12) and the caveat the repo states for them, plus the regulation
 * snapshot date that GET /api/health returns (`snapshot`, null until it answers). The imperfect
 * in-scope correctness figure is shown on purpose: selective numbers would undercut the beat.
 * The activity strip follows LIVE_ACTIVITY_SOURCE (src/config.ts) and is off by default.
 */
import { useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

import { LIVE_ACTIVITY_SOURCE, REPO_URL } from '../../config'
import { formatDate } from '../../lib/format'
import { useLiveActivity } from '../../lib/liveActivity'
import { Icon } from '../Icon'
import { Chapter } from './Chapter'

// Values copied from RESULTS.md, never computed here; the R number is shown beside each one.
const MEASURED = [
  { value: 40, of: 40, what: 'test scenarios kept to the right scope, in or out of what Niyam covers', ref: 'R14' },
  { value: 27, of: 30, what: 'in-scope answers judged correct by a second model, not yet calibrated against people', ref: 'R14' },
  { value: 35, of: 35, what: 'held out questions where the right paragraph ranked first', ref: 'R12' },
]

function useCountUp(target: number, run: boolean): number {
  const reduce = useReducedMotion()
  const [value, setValue] = useState(reduce ? target : 0)
  useEffect(() => {
    if (!run || reduce) {
      if (reduce) setValue(target)
      return
    }
    // Counts in whole steps on a fixed cadence, like a tally, rather than an eased blur of digits.
    let current = 0
    const step = Math.max(1, Math.round(target / 12))
    const timer = window.setInterval(() => {
      current = Math.min(target, current + step)
      setValue(current)
      if (current >= target) window.clearInterval(timer)
    }, 55)
    return () => window.clearInterval(timer)
  }, [run, reduce, target])
  return value
}

function Measured({ value, of, what, refId, run }: { value: number; of: number; what: string; refId: string; run: boolean }) {
  const shown = useCountUp(value, run)
  return (
    <li className="proof-stat">
      <span className="proof-number" aria-hidden="true">
        {shown}
        <span className="proof-of"> of {of}</span>
      </span>
      <span className="sr-only">
        {value} of {of}
      </span>
      <span className="proof-what">{what}</span>
      <span className="label proof-ref">{refId} in RESULTS.md</span>
    </li>
  )
}

export function LiveProof({ snapshot }: { snapshot: string | null }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.4 })
  const activity = useLiveActivity(LIVE_ACTIVITY_SOURCE, snapshot !== null)

  return (
    <section className="beat beat-proof-live" aria-labelledby="live-title">
      <div className="wrap">
        <div className="beat-head">
          <Chapter n={5}>Measured</Chapter>
          <h2 id="live-title" className="display beat-title">
            Measured, not promised.
          </h2>
          <p className="beat-lede">
            Niyam is tested stage by stage. These are the results as recorded, misses included, each
            with its entry in the repository's results log.
          </p>
        </div>

        <div ref={ref} className="proof-grid">
          <ul className="proof-stats">
            {MEASURED.map((m) => (
              <Measured key={m.what} value={m.value} of={m.of} what={m.what} refId={m.ref} run={inView} />
            ))}
          </ul>

          <aside className="proof-side card">
            <p className="label">Regulation text</p>
            {snapshot ? (
              <p className="proof-snapshot">
                <span className="live-dot" aria-hidden="true" />
                <span>
                  As of <strong className="mono">{formatDate(snapshot)}</strong>, read live from the
                  API
                </span>
              </p>
            ) : (
              <p className="proof-snapshot muted">8 CFR 214.2(f), from the official eCFR text.</p>
            )}
            <p className="small muted">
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
