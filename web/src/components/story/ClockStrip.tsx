/**
 * ClockStrip: the "already running" line of the hero headline made visible. Thirty day squares
 * fill one at a time like a clock ticking through a 30 day window; the last square is the
 * deadline. Story beat 1 (Hook). Illustrative only: it shows no student data and no date.
 * Pauses when off screen; under reduced motion it rests at a fixed, readable state.
 */
import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

const DAYS = 30
const TICK_MS = 140
const HOLD_TICKS = 8

export function ClockStrip() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const [tick, setTick] = useState(0)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? false))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (reduce || !visible) return
    // Steps on a fixed cadence, like a second hand, then holds on the full window before restarting.
    const timer = window.setInterval(() => setTick((t) => (t + 1) % (DAYS + HOLD_TICKS)), TICK_MS)
    return () => window.clearInterval(timer)
  }, [reduce, visible])

  const filled = reduce ? 18 : Math.min(DAYS, tick)

  return (
    <div ref={ref} className="clock-strip" aria-hidden="true">
      <span className="clock-strip-label mono">Day 1</span>
      <span className="clock-strip-days">
        {Array.from({ length: DAYS }, (_, i) => {
          const deadline = i === DAYS - 1
          const state = i < filled ? (deadline ? ' is-deadline-hit' : ' is-on') : deadline ? ' is-deadline' : ''
          const head = i === filled - 1 && !deadline ? ' is-head' : ''
          return <i key={i} className={`clock-day${state}${head}`} />
        })}
      </span>
      <span className="clock-strip-label mono">Day 30</span>
    </div>
  )
}
