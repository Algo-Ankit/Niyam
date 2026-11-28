/**
 * HowItWorks: story beat 4. The six real pipeline stages (STAGES and STAGE_INFO, the same data
 * the live tracker uses), each shown doing its job on the recorded answer. On wide screens the
 * section pins and scroll walks through the stages; on phones and under reduced motion every
 * stage is listed in order, so nothing depends on scrolling to be read.
 */
import { useMotionValueEvent, useScroll } from 'motion/react'
import { useRef, useState, type ReactNode } from 'react'

import { STAGE_INFO, factLabel, formatDate, formatValue, shortCitation } from '../lib/format'
import { RECORDED } from '../lib/storyData'
import { STAGES, type Stage } from '../lib/types'
import { Icon } from './Icon'
import { Chapter } from './story/Chapter'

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

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    setActive(Math.min(STAGES.length - 1, Math.max(0, Math.floor(value * STAGES.length))))
  })

  return (
    <section id="how" className="beat beat-how" aria-labelledby="how-title">
      <div ref={pinRef} className="how-pin">
        <div className="how-sticky">
          <div className="wrap how-grid">
            <div className="beat-head how-head">
              <Chapter n={4}>How it works</Chapter>
              <h2 id="how-title" className="display beat-title">
                Two jobs for AI. Everything else is code.
              </h2>
              <p className="beat-lede">
                A language model reads your words and writes the explanation. Plain code computes
                every date and checks the answer before you see it.
              </p>
              <p className="how-legend small">
                <span className="node-key ai" aria-hidden="true" /> AI
                <span className="node-key code" aria-hidden="true" /> Code
                <span className="node-key search" aria-hidden="true" /> Search
              </p>
            </div>
            <ol className="how-stages">
              {STAGES.map((stage, i) => {
                const info = STAGE_INFO[stage]
                return (
                  <li
                    key={stage}
                    className={`how-stage who-${info.who.toLowerCase()}${i === active ? ' is-active' : ''}${i < active ? ' is-done' : ''}`}
                  >
                    <div className="how-stage-head">
                      <span className="node" aria-hidden="true">
                        <span className="mono">{i + 1}</span>
                      </span>
                      <span className="how-stage-label">{info.label}</span>
                      <span className="label">{info.who}</span>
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
