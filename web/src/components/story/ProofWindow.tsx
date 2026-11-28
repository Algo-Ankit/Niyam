/**
 * ProofWindow: story beat 6. The real answer screen, not a mockup: the recorded reply rendered
 * by the same Results component live answers use, inside a frame drawn like a boarding pass. Its
 * stub holds the facts the answer was computed from (asked on, program end, DSO recommendation,
 * the cited paragraph), all read from the recorded reply, above a perforated tear line. The pass
 * sits over a real sky photo (CC0, docs/revamp/CREDITS.md), rises into place when it scrolls
 * into view, the question types itself in as a message, then the answer appears.
 * Props: `onSample` replays the recorded answer through the live pipeline tracker above (null
 * once a conversation exists, matching the hero), `busy` disables it while an answer runs;
 * `onAsk` focuses the question box. Data: RECORDED and DEMO_AS_OF.
 */
import { useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

import { DEMO_AS_OF, DEMO_MESSAGE } from '../../lib/demo'
import { factLabel, formatValue, shortCitation } from '../../lib/format'
import { RECORDED } from '../../lib/storyData'
import { Icon } from '../Icon'
import { Results } from '../Results'
import { BeatHead } from './Chapter'

const CHAR_MS = 16

// The stub of the pass: when it was asked, the dates the answer used, and the paragraph it cites.
const STUB = [
  { label: 'Asked on', value: formatValue(DEMO_AS_OF) },
  ...Object.entries(RECORDED.facts)
    .filter(([, v]) => v !== null)
    .map(([name, v]) => ({ label: factLabel(name), value: formatValue(v) })),
  ...(RECORDED.citations[0] ? [{ label: 'Cites', value: shortCitation(RECORDED.citations[0]) }] : []),
]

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
    <section id="proof" className="beat beat-window beat-panel" aria-labelledby="proof-title">
      <div className="wrap">
        <BeatHead
          n={6}
          chapter="The real thing"
          id="proof-title"
          title="This is the answer screen."
          lede="A real answer from the live pipeline, recorded so you can read it without using the free quota."
        >
          <button type="button" className="btn btn-primary" onClick={onAsk}>
            Check my deadlines
          </button>
          {onSample && (
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={onSample}>
              <Icon name="play" />
              Replay with live stages
            </button>
          )}
        </BeatHead>

        <div className="window-stage">
          <img
            className="window-sky"
            src="/images/story/sky-clouds.jpg"
            width={1024}
            height={680}
            loading="lazy"
            decoding="async"
            alt=""
          />
          <div ref={frameRef} className={`window${inView ? ' is-in' : ''}`}>
            <div className="pass-head">
              <p className="pass-brand" aria-hidden="true">
                <span className="mono pass-code">NIYAM</span>
                <span className="pass-route mono">
                  Your dates
                  <span className="pass-route-line">
                    <Icon name="plane" />
                  </span>
                  Cited deadlines
                </span>
                <span className="window-tag mono">Recorded</span>
              </p>
              <dl className="pass-fields">
                {STUB.map((f) => (
                  <div key={f.label}>
                    <dt className="label">{f.label}</dt>
                    <dd className="mono">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="pass-tear" aria-hidden="true" />
            {/* data-lenis-prevent: the wheel scrolls this panel natively instead of the smoothed page. */}
            <div className="window-body" tabIndex={0} aria-label="Recorded answer, scrollable" data-lenis-prevent>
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
      </div>
    </section>
  )
}
