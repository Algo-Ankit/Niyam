/**
 * Tension: story beat 2. Shows the problem before the product: thirteen real clocks from the
 * rules engine, each ticking at its own pace and sitting loose, then a compare slider where a
 * confident guess sits over the computed answer from the recorded reply.
 * Data: CLOCKS and RECORDED from lib/storyData. Props: none.
 *
 * The slider is a native range input stretched over the whole stage, so dragging anywhere on it
 * works and arrow keys work too. The split moves two layers with transform only (a clip window
 * and its counter shift), so dragging never repaints the panels.
 */
import { useInView } from 'motion/react'
import { useRef, useState, type CSSProperties } from 'react'

import { formatDate, shortCitation } from '../../lib/format'
import { CLOCKS, RECORDED } from '../../lib/storyData'
import { Icon } from '../Icon'
import { BeatHead, rv, useReveal } from './Chapter'

const window0 = RECORDED.findings.find((f) => f.rule === 'opt_filing_window')

// Deterministic loose placement: the same "scattered" picture on every load, no Math.random.
function loose(i: number): CSSProperties {
  return {
    ['--rv' as string]: i,
    ['--tilt' as string]: `${((i * 7) % 5) - 2}deg`,
    ['--bob' as string]: `${((i * 5) % 3) - 1}`,
    ['--from-x' as string]: `${(((i * 37) % 9) - 4) * 14}px`,
    ['--from-y' as string]: `${(((i * 23) % 7) - 3) * 12 + 28}px`,
    ['--period' as string]: `${5 + ((i * 3) % 7)}s`,
    ['--drift' as string]: `${-0.6 * i}s`,
  } as CSSProperties
}

export function Tension() {
  const [split, setSplit] = useState(50)
  const [clocksRef, clocksIn] = useReveal<HTMLUListElement>(0.2)
  // Not once: the ticking hands and drift pause whenever the clocks leave the screen.
  const clocksVisible = useInView(clocksRef)
  const compareRef = useRef<HTMLElement>(null)
  const compareIn = useInView(compareRef, { once: true, amount: 0.35 })

  return (
    <section className="beat beat-tension beat-panel" aria-labelledby="tension-title">
      <div className="wrap">
        <BeatHead
          n={2}
          chapter="The problem"
          id="tension-title"
          title="One regulation. A dozen clocks."
          lede="Each clock starts from a different date, and some depend on each other. Miss one and your status can be at risk."
        />

        <ul
          ref={clocksRef}
          className={`clocks reveal${clocksIn ? ' is-in' : ''}${clocksVisible ? ' is-live' : ''}`}
          aria-label="Clocks in 8 CFR 214.2(f)"
        >
          {CLOCKS.map((clock, i) => (
            <li key={`${clock.value}-${clock.what}`} className="clock rv-loose" style={loose(i)}>
              <span className="clock-card">
                <span className="clock-dial" aria-hidden="true">
                  <span className="clock-hand" />
                </span>
                <span className="clock-value">{clock.value}</span>
                <span className="clock-what">{clock.what}</span>
              </span>
            </li>
          ))}
        </ul>

        {window0 && window0.opens && window0.closes && (
          <figure ref={compareRef} className={`compare reveal${compareIn ? ' is-in' : ''}`}>
            <figcaption className="compare-q rv" style={rv(0)}>
              <span className="label">Same question, two answers</span>
              <span className="compare-q-text">{RECORDED.question}</span>
            </figcaption>
            <div className="compare-stage rv" style={{ ...rv(1), ['--split' as string]: `${split}%` }}>
              <div className="compare-panel compare-niyam">
                <span className="compare-tag compare-tag-niyam">
                  <Icon name="check" />
                  Niyam, computed by code
                </span>
                <p className="compare-answer">
                  {formatDate(window0.opens)} to {formatDate(window0.closes)}
                </p>
                <p className="compare-note">
                  90 days before to 30 days after the program end, and within 30 days of the DSO
                  recommendation.
                </p>
                <span className="cite mono">{shortCitation(window0.citation)}</span>
              </div>
              <div className="compare-clip">
                <div className="compare-panel compare-guess">
                  <span className="compare-tag compare-tag-guess">A confident guess</span>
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
              </div>
              <div className="compare-handle" aria-hidden="true">
                <span className="compare-knob">
                  <Icon name="chevron" className="icon compare-knob-left" />
                  <Icon name="chevron" className="icon" />
                </span>
              </div>
              <label className="compare-range">
                <span className="sr-only">Slide to compare the guess with the computed answer</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={split}
                  aria-valuetext={`${split} percent of the guess shown`}
                  onChange={(e) => setSplit(Number(e.target.value))}
                />
              </label>
            </div>
            <p className="compare-hint small rv" style={rv(2)} aria-hidden="true">
              Drag across the card, or use the arrow keys.
            </p>
          </figure>
        )}
      </div>
    </section>
  )
}
