/**
 * HowItWorks: story beat 4, drawn as a flight route. The six real pipeline stages (STAGES and
 * STAGE_INFO, the same data the live tracker uses) are six gates on one dotted route, and each
 * gate's card shows what that stage produced on the recorded answer (StageOutput).
 * Data: RECORDED through StageOutput, STAGES, STAGE_INFO. Props: none.
 *
 * Pinned (wide, tall screens with motion allowed): the section holds still while scrolling moves
 * a small plane from gate to gate. It waits at a gate for most of that stage's share of the
 * scroll and hops to the next one in the rest, so it reads as stops, not a slider. The rail fills
 * behind it, a counter reads "04 / 06", gates already passed get a cleared stamp, and the current
 * gate's card cross-fades in under the route in 200 ms, joined to its gate by a short dashed drop. Plane, rail and stamp move with
 * transform and opacity only.
 * Stacked (phones, short screens, reduced motion): the same ordered list as cards on a vertical
 * dotted route, every card visible, so nothing depends on scrolling to be read.
 *
 * Screen readers hear each gate as "Read, AI stage": the visual gate number is hidden, and the
 * hidden comma and "stage" keep the label and the owner badge from running together.
 */
import { motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react'
import { useRef, useState, type CSSProperties } from 'react'

import { OWNER_LABEL, STAGE_INFO } from '../lib/format'
import { STAGES } from '../lib/types'
import { Icon } from './Icon'
import { Clouds } from './story/beats/Clouds'
import { StageOutput } from './story/beats/StageOutput'
import { BeatHead, rv, useReveal } from './story/Chapter'

const LAST = STAGES.length - 1
// Share of each stage's scroll spent hopping to its gate; the rest is spent waiting there.
const HOP = 0.3
const pad2 = (n: number) => String(n).padStart(2, '0')

/** Scroll progress (0 to 1) to a position on the route in gate units (0 to LAST). */
function gatePosition(progress: number) {
  const s = Math.min(STAGES.length - 1e-6, Math.max(0, progress * STAGES.length))
  const gate = Math.floor(s)
  const into = s - gate
  if (gate === 0 || into >= HOP) return gate
  const t = into / HOP
  return gate - 1 + t * t * (3 - 2 * t)
}

export function HowItWorks() {
  const pinRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const { scrollYProgress } = useScroll({ target: pinRef, offset: ['start start', 'end end'] })
  const position = useTransform(scrollYProgress, gatePosition)
  const fill = useTransform(position, (p) => p / LAST)
  const planeX = useTransform(fill, (f) => `${f * 100}%`)
  // A short arc between gates: the plane lifts mid hop and sets down at the next gate.
  const hop = useTransform(position, (p) => -7 * Math.sin(Math.PI * (p - Math.floor(p))))
  const [listRef, listIn] = useReveal<HTMLOListElement>(0.1)

  useMotionValueEvent(position, 'change', (p) => setActive(Math.round(p)))

  return (
    <section id="how" className="beat beat-how beat-panel" aria-labelledby="how-title">
      <Clouds />
      <div ref={pinRef} className="how-pin">
        <div className="how-sticky">
          <div className="wrap how-grid">
            <div className="how-top">
              <BeatHead
                n={4}
                chapter="How it works"
                id="how-title"
                title="Two jobs for Niyam Intelligence. Everything else is code."
                lede="Niyam Intelligence reads your words and writes the explanation. Plain code computes every date and checks the answer before you see it."
                align="start"
              />
              <div className="how-meta">
                <p className="how-legend">
                  <span className="how-legend-item">
                    <span className="gate-key ai" aria-hidden="true" /> Niyam Intelligence
                  </span>
                  <span className="how-legend-item">
                    <span className="gate-key code" aria-hidden="true" /> Code
                  </span>
                  <span className="how-legend-item">
                    <span className="gate-key search" aria-hidden="true" /> Search
                  </span>
                </p>
                <p className="how-counter mono" aria-hidden="true">
                  <span key={active} className="how-counter-now">
                    {pad2(active + 1)}
                  </span>
                  <span className="how-counter-of"> / {pad2(STAGES.length)}</span>
                </p>
              </div>
            </div>

            <div className="how-route" style={{ ['--active' as string]: active } as CSSProperties}>
              <div className="how-track" aria-hidden="true">
                <motion.span className="how-track-fill" style={{ scaleX: fill }} />
                <motion.span className="how-plane-lane" style={{ x: planeX }}>
                  <motion.span className="how-plane" style={{ y: hop }}>
                    <Icon name="plane" />
                  </motion.span>
                </motion.span>
              </div>

              <ol ref={listRef} className={`how-stages reveal${listIn ? ' is-in' : ''}`}>
                {STAGES.map((stage, i) => {
                  const info = STAGE_INFO[stage]
                  const state = i === active ? ' is-active' : i < active ? ' is-done' : ''
                  return (
                    <li key={stage} className={`how-stage rv who-${info.who.toLowerCase()}${state}`} style={rv(i)}>
                      <h3 className="how-stage-head">
                        <span className="gate" aria-hidden="true">
                          <span className="gate-n mono">{pad2(i + 1)}</span>
                          <span className="gate-stamp">
                            <Icon name="check" />
                          </span>
                        </span>
                        <span className="how-stage-name">
                          <span className="how-stage-label">
                            {info.label}
                            <span className="sr-only">,</span>
                          </span>{' '}
                          <span className="how-stage-who">
                            {OWNER_LABEL[info.who]}
                            <span className="sr-only"> stage</span>
                          </span>
                        </span>
                      </h3>
                      <div className="how-stage-body">
                        <div className="how-card">
                          <div className="how-card-stub">
                            <span className="label" aria-hidden="true">
                              Gate {pad2(i + 1)}
                            </span>
                            <p className="how-note">{info.note}.</p>
                          </div>
                          <div className="how-card-main">
                            <p className="label">On the recorded answer</p>
                            <StageOutput stage={stage} />
                          </div>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
