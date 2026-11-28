/**
 * ClockStrip: the "already running" line of the hero headline made visible. Thirty day squares
 * light one at a time like a clock ticking through a 30 day window, the newest one flashing
 * cobalt as it lands; the last square is the deadline and lights cobalt with a soft halo when the
 * count reaches it. After a short hold the window rolls off in the same order and starts again.
 * Story beat 1 (Hook). Illustrative only: it shows no student data and no date. No props.
 *
 * Every square runs the same CSS keyframes, offset by its index, so the clock never causes a
 * React render; only opacity and transform change. An observer pauses it off screen, and under
 * reduced motion it rests at a fixed, readable state (18 days used, the deadline still ahead).
 */
import { useEffect, useRef, type CSSProperties } from 'react'

const DAYS = 30
const REST = 18

export function ClockStrip() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    // Writes one attribute when visibility changes; the CSS pauses every square at once, so they
    // resume in step.
    const observer = new IntersectionObserver(([entry]) => {
      node.dataset.paused = entry?.isIntersecting ? 'false' : 'true'
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className="clock-strip" aria-hidden="true">
      <span className="clock-strip-label mono">Day 1</span>
      <span className="clock-strip-days">
        {Array.from({ length: DAYS }, (_, i) => {
          const deadline = i === DAYS - 1
          const className = deadline ? 'clock-day is-deadline' : i < REST ? 'clock-day is-rest' : 'clock-day'
          return <i key={i} className={className} style={{ '--i': i } as CSSProperties} />
        })}
      </span>
      <span className="clock-strip-label clock-strip-end mono">
        <span>Day 30</span>
        <span className="clock-strip-due" style={{ '--i': DAYS - 1 } as CSSProperties}>
          Day 30
        </span>
      </span>
    </div>
  )
}
