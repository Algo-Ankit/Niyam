/**
 * ProofWindow: story beat 6. The real answer screen, not a mockup: the recorded reply rendered
 * by the same Results component live answers use, inside a window frame. The question types
 * itself in when the window scrolls into view, then the answer appears.
 * Props: `onSample` replays the recorded answer through the live pipeline tracker above (null
 * once a conversation exists, matching the hero), `busy` disables it while an answer runs;
 * `onAsk` focuses the question box. Data: RECORDED and DEMO_AS_OF.
 */
import { useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

import { DEMO_AS_OF, DEMO_MESSAGE } from '../../lib/demo'
import { RECORDED } from '../../lib/storyData'
import { Icon } from '../Icon'
import { Results } from '../Results'
import { Chapter } from './Chapter'

const CHAR_MS = 22

export function ProofWindow({
  onSample,
  onAsk,
  busy,
}: {
  onSample: (() => void) | null
  onAsk: () => void
  busy: boolean
}) {
  const reduce = useReducedMotion()
  const frameRef = useRef<HTMLDivElement>(null)
  const inView = useInView(frameRef, { once: true, amount: 0.3 })
  const [typed, setTyped] = useState(reduce ? DEMO_MESSAGE.length : 0)
  const done = typed >= DEMO_MESSAGE.length

  useEffect(() => {
    if (!inView || done) return
    if (reduce) {
      setTyped(DEMO_MESSAGE.length)
      return
    }
    const timer = window.setInterval(() => setTyped((n) => Math.min(DEMO_MESSAGE.length, n + 1)), CHAR_MS)
    return () => window.clearInterval(timer)
  }, [inView, done, reduce])

  return (
    <section id="proof" className="beat beat-window" aria-labelledby="proof-title">
      <div className="wrap">
        <div className="beat-head-row">
          <div className="beat-head">
            <Chapter n={6}>The real thing</Chapter>
            <h2 id="proof-title" className="display beat-title">
              This is the answer screen.
            </h2>
            <p className="beat-lede">
              A real answer from the live pipeline, recorded so you can read it without using the
              free quota.
            </p>
          </div>
          <div className="beat-actions">
            <button type="button" className="btn btn-primary" onClick={onAsk}>
              Check my deadlines
            </button>
            {onSample && (
              <button type="button" className="btn btn-secondary" disabled={busy} onClick={onSample}>
                <Icon name="play" />
                Replay with live stages
              </button>
            )}
          </div>
        </div>

        <div ref={frameRef} className="window">
          <div className="window-bar" aria-hidden="true">
            <span className="window-squares">
              <i />
              <i />
              <i />
            </span>
            <span className="mono">niyam / recorded answer</span>
          </div>
          <div className="window-body" tabIndex={0} aria-label="Recorded answer, scrollable">
            <div className="window-ask">
              <span className="label">Question</span>
              <p className="window-typed">
                <span aria-hidden="true">{DEMO_MESSAGE.slice(0, typed)}</span>
                {!done && <span className="caret" aria-hidden="true" />}
                <span className="sr-only">{DEMO_MESSAGE}</span>
              </p>
            </div>
            {done && <Results reply={RECORDED} asOf={DEMO_AS_OF} sample={true} turnPrefix="proof-" />}
          </div>
        </div>
      </div>
    </section>
  )
}
