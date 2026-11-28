/**
 * HowItWorks: story beat 4. The six real pipeline stages (STAGES and STAGE_INFO, the same data
 * the live tracker uses), each shown doing its job on the recorded answer. On wide, tall screens
 * the section pins and scroll walks through the stages; on phones, short screens and under
 * reduced motion every stage is listed in order, so nothing depends on scrolling to be read.
 * Data: RECORDED (lib/storyData), STAGES, STAGE_INFO. Props: none.
 *
 * Pinned layout: the stage list sits on the left with a progress rail filled straight from the
 * scroll position, and every stage's demo is stacked in one panel on the right. Switching stage
 * only cross-fades opacity and transform and slides one highlight, so nothing reflows while
 * pinned. The list and its items use display: contents there, which keeps a single ordered list
 * in the markup for the stacked layout and for screen readers.
 */
import { motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react'
import { useRef, useState, type CSSProperties, type ReactNode } from 'react'

import { STAGE_INFO, factLabel, formatDate, formatValue, shortCitation } from '../lib/format'
import { RECORDED } from '../lib/storyData'
import { STAGES, type Stage } from '../lib/types'
import { Icon } from './Icon'
import { BeatHead, rv, useReveal } from './story/Chapter'

const window0 = RECORDED.findings.find((f) => f.rule === 'opt_filing_window')
const facts = Object.entries(RECORDED.facts).filter(([, v]) => v !== null)
const firstSentence = (RECORDED.explanation ?? '').split(/(?<=\.)\s/)[0]?.replace(/\s*\[[^\]]+\]/g, '') ?? ''

const DEMO: Record<Stage, ReactNode> = {
  extract: (
    <dl className="how-facts">
      {facts.map(([name, value]) => (
        <div key={name}>
          <dt>{factLabel(name)}</dt>
          <dd className="mono">{formatValue(value)}</dd>
        </div>
      ))}
    </dl>
  ),
  rules: window0?.opens && window0.closes && (
    <p className="how-big">
      <span className="label">OPT filing window</span>
      <span className="mono">
        {formatDate(window0.opens)} to {formatDate(window0.closes)}
      </span>
    </p>
  ),
  retrieve: (
    <ul className="how-cites">
      {RECORDED.provisions.map((p) => (
        <li key={p.citation} className="cite mono">
          {shortCitation(p.citation)}
        </li>
      ))}
    </ul>
  ),
  rerank: (
    <p className="how-big">
      <span className="label">Paragraph the answer cites</span>
      <span className="cite mono">{shortCitation(RECORDED.citations[0] ?? '')}</span>
    </p>
  ),
  explain: <p className="how-quote">"{firstSentence}"</p>,
  verify: (
    <ul className="how-checks">
      <li className="ok">
        <Icon name="check" />
        Every date in the text was computed by code
      </li>
      <li className="ok">
        <Icon name="check" />
        Every citation was one of the paragraphs given
      </li>
      <li className="bad">
        <Icon name="cross" />
        <span>
          An invented date such as <s>July 14, 2026</s> would hide the explanation
        </span>
      </li>
    </ul>
  ),
}

export function HowItWorks() {
  const pinRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const { scrollYProgress } = useScroll({ target: pinRef, offset: ['start start', 'end end'] })
  // The rail reaches a stage's node in the middle of that stage's share of the scroll.
  const railFill = useTransform(scrollYProgress, (v) =>
    Math.min(1, Math.max(0, (v * STAGES.length - 0.5) / (STAGES.length - 1))),
  )
  const [listRef, listIn] = useReveal<HTMLOListElement>(0.1)

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    setActive(Math.min(STAGES.length - 1, Math.max(0, Math.floor(value * STAGES.length))))
  })

  return (
    <section id="how" className="beat beat-how beat-panel" aria-labelledby="how-title">
      <div ref={pinRef} className="how-pin">
        <div className="how-sticky">
          <div className="wrap how-grid" style={{ ['--active' as string]: active } as CSSProperties}>
            <div className="how-head">
              <BeatHead
                n={4}
                chapter="How it works"
                id="how-title"
                title="Two jobs for AI. Everything else is code."
                lede="A language model reads your words and writes the explanation. Plain code computes every date and checks the answer before you see it."
                align="start"
              />
              <p className="how-legend small">
                <span className="how-legend-item">
                  <span className="node-key ai" aria-hidden="true" /> AI
                </span>
                <span className="how-legend-item">
                  <span className="node-key code" aria-hidden="true" /> Code
                </span>
                <span className="how-legend-item">
                  <span className="node-key search" aria-hidden="true" /> Search
                </span>
              </p>
            </div>

            <div className="how-rail" aria-hidden="true">
              <motion.span className="how-rail-fill" style={{ scaleY: railFill }} />
            </div>
            <span className="how-spot" aria-hidden="true" />
            <div className="how-panel" aria-hidden="true">
              <span className="how-panel-step mono">
                Stage {String(active + 1).padStart(2, '0')} / {String(STAGES.length).padStart(2, '0')}
              </span>
            </div>

            <ol ref={listRef} className={`how-stages reveal${listIn ? ' is-in' : ''}`}>
              {STAGES.map((stage, i) => {
                const info = STAGE_INFO[stage]
                return (
                  <li
                    key={stage}
                    className={`how-stage rv who-${info.who.toLowerCase()}${i === active ? ' is-active' : ''}${i < active ? ' is-done' : ''}`}
                    style={rv(i)}
                  >
                    <div className="how-stage-head">
                      <span className="node" aria-hidden="true">
                        <span className="mono">{i + 1}</span>
                      </span>
                      <span className="how-stage-label">{info.label}</span>
                      <span className="label how-stage-who">{info.who}</span>
                    </div>
                    <div className="how-stage-body">
                      <p className="how-note">{info.note}.</p>
                      <div className="how-demo">{DEMO[stage]}</div>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}
