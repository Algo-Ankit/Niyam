/**
 * Tension: story beat 2. Shows the problem before the product: thirteen real clocks from the
 * rules engine drifting loose, then a compare slider where a confident guess sits over the
 * computed answer from the recorded reply. Data: CLOCKS and RECORDED from lib/storyData.
 */
import { useState } from 'react'

import { formatDate, shortCitation } from '../../lib/format'
import { CLOCKS, RECORDED } from '../../lib/storyData'
import { Icon } from '../Icon'
import { Chapter } from './Chapter'

const window0 = RECORDED.findings.find((f) => f.rule === 'opt_filing_window')

export function Tension() {
  const [split, setSplit] = useState(50)

  return (
    <section className="beat beat-tension" aria-labelledby="tension-title">
      <div className="wrap">
        <div className="beat-head">
          <Chapter n={2}>The problem</Chapter>
          <h2 id="tension-title" className="display beat-title">
            One regulation. A dozen clocks.
          </h2>
          <p className="beat-lede">
            Each clock starts from a different date, and some depend on each other. Miss one and
            your status can be at risk.
          </p>
        </div>

        <ul className="clocks" aria-label="Clocks in 8 CFR 214.2(f)">
          {CLOCKS.map((clock, i) => (
            <li key={`${clock.value}-${clock.what}`} className="clock" style={{ ['--i' as string]: i }}>
              <span className="clock-value">{clock.value}</span>
              <span className="clock-what">{clock.what}</span>
            </li>
          ))}
        </ul>

        {window0 && window0.opens && window0.closes && (
          <figure className="compare">
            <figcaption className="compare-q">
              <span className="label">Same question, two answers</span>
              <span>{RECORDED.question}</span>
            </figcaption>
            <div className="compare-stage" style={{ ['--split' as string]: `${split}%` }}>
              <div className="compare-panel compare-niyam" aria-hidden={split > 92}>
                <span className="label">Niyam, computed by code</span>
                <p className="compare-answer">
                  {formatDate(window0.opens)} to {formatDate(window0.closes)}
                </p>
                <p className="compare-note">
                  90 days before to 30 days after the program end, and within 30 days of the DSO
                  recommendation.
                </p>
                <span className="cite mono">{shortCitation(window0.citation)}</span>
              </div>
              <div className="compare-panel compare-guess" aria-hidden={split < 8}>
                <span className="label">A confident guess</span>
                <p className="compare-answer">
                  <s>About July 14, 2026</s>
                </p>
                <p className="compare-note">
                  "You get 60 days after graduation." No date arithmetic, no paragraph, and it is
                  out by a month.
                </p>
                <span className="compare-flag">
                  <Icon name="cross" />
                  No citation
                </span>
              </div>
              <div className="compare-handle" aria-hidden="true">
                <span />
              </div>
            </div>
            <label className="compare-range">
              <span className="sr-only">Slide to compare the guess with the computed answer</span>
              <input
                type="range"
                min={0}
                max={100}
                value={split}
                onChange={(e) => setSplit(Number(e.target.value))}
              />
            </label>
          </figure>
        )}
      </div>
    </section>
  )
}
