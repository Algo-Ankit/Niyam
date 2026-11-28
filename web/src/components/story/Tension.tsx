/**
 * Tension: story beat 2. Shows the problem before the product: the thirteen real clocks the rules
 * engine tracks, as luggage tags that drift into place, then a compare slider where a confident
 * guess sits over the computed answer from the recorded reply.
 * Data: CLOCKS and RECORDED from lib/storyData. Props: none.
 *
 * The slider is one focusable knob (role slider) plus pointer handling on the whole stage, so a
 * drag can start anywhere and a vertical swipe still scrolls the page (touch-action: pan-y).
 * A touch moves the split only once it drags sideways; a vertical swipe ends as a page scroll.
 * Moves are written straight to a CSS variable once per frame, never through React state, and
 * the split moves two layers with transform only, so dragging never repaints the panels. A click
 * away from the knob, or an arrow key, glides there in 160 ms; a drag follows the pointer
 * exactly. The first time the stage is in view the split nudges once to show it can move.
 */
import { useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'

import { formatDate, shortCitation } from '../../lib/format'
import { CLOCKS, RECORDED } from '../../lib/storyData'
import { Icon } from '../Icon'
import { Photo, STORY_PHOTOS } from '../media'
import { Clouds } from './beats/Clouds'
import { BeatHead, rv, useReveal } from './Chapter'

const window0 = RECORDED.findings.find((f) => f.rule === 'opt_filing_window')
const START = 50
const NUDGE_MS = 900

// Deterministic drift: the same arrival on every load, no Math.random.
function drift(i: number): CSSProperties {
  return {
    ['--rv' as string]: i,
    ['--from-x' as string]: `${(((i * 37) % 9) - 4) * 5}px`,
    ['--from-y' as string]: `${12 + ((i * 23) % 5) * 3}px`,
    ['--tilt' as string]: `${(((i * 7) % 5) - 2) * 1.5}deg`,
  } as CSSProperties
}

const clamp = (v: number) => Math.min(100, Math.max(0, v))

export function Tension() {
  const reduce = useReducedMotion()
  const [clocksRef, clocksIn] = useReveal<HTMLUListElement>(0.2)
  const compareRef = useRef<HTMLElement>(null)
  const compareIn = useInView(compareRef, { once: true, amount: 0.35 })
  const stageRef = useRef<HTMLDivElement>(null)
  const knobRef = useRef<HTMLSpanElement>(null)
  const split = useRef(START)
  const frame = useRef(0)
  const dragging = useRef(false)
  const touched = useRef(false)

  function apply(value: number) {
    const v = clamp(value)
    split.current = v
    stageRef.current?.style.setProperty('--split', `${v}%`)
    const knob = knobRef.current
    if (knob) {
      const shown = Math.round(v)
      knob.setAttribute('aria-valuenow', String(shown))
      knob.setAttribute('aria-valuetext', `${shown} percent of the guess shown`)
    }
  }

  function glide(on: boolean) {
    stageRef.current?.classList.toggle('is-glide', on)
  }

  function fromPointer(clientX: number) {
    const box = stageRef.current?.getBoundingClientRect()
    if (!box || box.width === 0) return split.current
    return ((clientX - box.left) / box.width) * 100
  }

  function stopNudge() {
    touched.current = true
    cancelAnimationFrame(frame.current)
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    // The knob is not rendered on phones, where the two answers are stacked instead.
    if (!e.isPrimary || e.button !== 0 || knobRef.current?.offsetParent == null) return
    stopNudge()
    dragging.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.classList.add('is-dragging')
    glide(true)
    // A touch may still turn out to be a vertical scroll, so it moves the split only once it drags.
    if (e.pointerType !== 'touch') apply(fromPointer(e.clientX))
    knobRef.current?.focus({ preventScroll: true })
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!dragging.current) return
    const x = e.clientX
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      glide(false)
      apply(fromPointer(x))
    })
  }

  function onPointerEnd(e: PointerEvent<HTMLDivElement>) {
    if (!dragging.current) return
    dragging.current = false
    e.currentTarget.classList.remove('is-dragging')
  }

  function onKeyDown(e: KeyboardEvent<HTMLSpanElement>) {
    const step = e.shiftKey ? 10 : 2
    const next: Record<string, number> = {
      ArrowLeft: split.current - step,
      ArrowDown: split.current - step,
      ArrowRight: split.current + step,
      ArrowUp: split.current + step,
      PageDown: split.current - 10,
      PageUp: split.current + 10,
      Home: 0,
      End: 100,
    }
    const value = next[e.key]
    if (value === undefined) return
    e.preventDefault()
    stopNudge()
    glide(true)
    apply(value)
  }

  // One nudge, 50 to 64 and back, the first time the stage is in view: it shows the split moves.
  useEffect(() => {
    if (!compareIn || reduce || touched.current) return
    let start = 0
    const tick = (now: number) => {
      if (!start) start = now
      const t = Math.min(1, (now - start) / NUDGE_MS)
      apply(START + 14 * Math.sin(Math.PI * t) * (1 - t * 0.15))
      if (t < 1) frame.current = requestAnimationFrame(tick)
      else apply(START)
    }
    const delay = window.setTimeout(() => {
      if (!touched.current) frame.current = requestAnimationFrame(tick)
    }, 450)
    return () => {
      window.clearTimeout(delay)
      cancelAnimationFrame(frame.current)
    }
  }, [compareIn, reduce])

  return (
    <section className="beat beat-tension beat-panel" aria-labelledby="tension-title">
      <Clouds />
      <div className="wrap">
        <BeatHead
          n={2}
          chapter="The problem"
          id="tension-title"
          title="One regulation. A dozen clocks."
          lede="Each clock starts from a different date, and some depend on each other. Miss one and your status can be at risk."
        />

        <div className="beat-photo-duo">
          <Photo {...STORY_PHOTOS.calendar} />
          <Photo {...STORY_PHOTOS.departures} />
        </div>

        <ul
          ref={clocksRef}
          className={`tags reveal${clocksIn ? ' is-in' : ''}`}
          aria-label="Clocks in 8 CFR 214.2(f)"
        >
          {CLOCKS.map((clock, i) => (
            <li key={`${clock.value}-${clock.what}`} className="tag" style={drift(i)}>
              <span className="tag-stub">
                <span className="tag-hole" aria-hidden="true" />
                <span className="tag-value mono">{clock.value}</span>
              </span>
              <span className="tag-what">{clock.what}</span>
            </li>
          ))}
        </ul>

        {window0 && window0.opens && window0.closes && (
          <figure ref={compareRef} className={`compare reveal${compareIn ? ' is-in' : ''}`}>
            <figcaption className="compare-q rv" style={rv(0)}>
              <span className="label">Same question, two answers</span>
              <span className="compare-q-text">{RECORDED.question}</span>
            </figcaption>
            <div className="rv" style={rv(1)}>
              <div
                ref={stageRef}
                className="compare-stage"
                style={{ ['--split' as string]: `${START}%` } as CSSProperties}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerEnd}
                onPointerCancel={onPointerEnd}
              >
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
                      "You get 60 days after graduation." No date arithmetic, no paragraph, and it
                      is out by a month.
                    </p>
                    <span className="compare-flag">
                      <Icon name="cross" />
                      No citation
                    </span>
                  </div>
                </div>
                <div className="compare-handle">
                  <span
                    ref={knobRef}
                    className="compare-knob"
                    role="slider"
                    tabIndex={0}
                    aria-label="Compare the guess with the computed answer"
                    aria-orientation="horizontal"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={START}
                    aria-valuetext={`${START} percent of the guess shown`}
                    onKeyDown={onKeyDown}
                  >
                    <Icon name="chevron" className="icon compare-knob-left" />
                    <Icon name="chevron" className="icon" />
                  </span>
                </div>
              </div>
            </div>
            <p className="compare-hint rv" style={rv(2)} aria-hidden="true">
              Drag across the card, or use the arrow keys.
            </p>
          </figure>
        )}
      </div>
    </section>
  )
}
