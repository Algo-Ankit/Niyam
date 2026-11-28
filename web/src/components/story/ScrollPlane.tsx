/**
 * ScrollPlane: the paper plane that carries the story down the page. Story beats 1 to 8.
 * The sheet of dates sits beside the hero and folds as the reader starts scrolling (read,
 * computed, cited and checked), then glides down the side margins, crossing the page only in the
 * quiet band between beats, and touches down on the deadline square of the Close beat.
 *
 * Performance: the flight path is sampled once into a lookup table, so each scroll frame is a
 * binary search over numbers plus a few attribute writes on a viewport sized, fixed layer. No
 * page tall layer is repainted, no filter runs, and no React render happens while scrolling.
 *
 * Wide screens only, and never under reduced motion: there the hero and Close show the self
 * contained PlaneScene instead, so no content depends on this layer. No data contract.
 */
import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

import { SHAPES, asPoints, blend, ease, type Point } from './PlaneScene'

const FOLD_PX = 280
const FLIGHT_SCALE = 0.6
const VIEW_LINE = 0.55
const CONTENT_MAX = 1168
const CROSS_PAD = 56
const SWAY_EVERY = 420
const MAX_DIVE_DEG = 55
const STEP = 6
const PLANE = SHAPES[3] as Point[]

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const list = window.matchMedia(query)
    const onChange = () => setMatches(list.matches)
    list.addEventListener('change', onChange)
    return () => list.removeEventListener('change', onChange)
  }, [query])
  return matches
}

export function ScrollPlane() {
  const reduce = useReducedMotion()
  // Below 1200px the side margins are too narrow to fly in without covering content.
  const wide = useMediaQuery('(min-width: 1200px)')
  if (reduce || !wide) return null
  return <ScrollPlaneLayer />
}

interface Flight {
  xs: Float32Array
  ys: Float32Array
  start: Point
  mainTop: number
  landingY: number
}

/**
 * A smooth path through points sorted top to bottom. Segments leave and arrive vertically, so the
 * curve never doubles back upward (the lookup depends on that) and never swings past its points;
 * the touchdown segment levels out so the plane lands nose first.
 */
function flightPath(points: Point[]): string {
  const first = points[0] as Point
  let d = `M${first[0]} ${first[1]}`
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i] as Point
    const [x2, y2] = points[i + 1] as Point
    if (i === points.length - 2) {
      const run = (x2 - x1) / 2
      d += ` C${x1 + run} ${y1} ${x2 - run} ${y2} ${x2} ${y2}`
    } else {
      const bend = (y2 - y1) / 2
      d += ` C${x1} ${y1 + bend} ${x2} ${y2 - bend} ${x2} ${y2}`
    }
  }
  return d
}

function planFlight(main: HTMLElement, sampler: SVGPathElement): Flight | null {
  const mainTop = main.getBoundingClientRect().top + window.scrollY
  const width = main.clientWidth
  const pageTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY - mainTop
  const margin = (width - Math.min(width, CONTENT_MAX)) / 2
  const sides = [margin / 2, width - margin / 2] as const
  const start: Point = [width * 0.84, FOLD_PX + window.innerHeight * VIEW_LINE - mainTop]
  const points: Point[] = [start]

  const hero = main.querySelector<HTMLElement>('header.hero')
  if (hero) points.push([sides[1], pageTop(hero) + hero.offsetHeight - CROSS_PAD])
  const beats = [...main.querySelectorAll<HTMLElement>('section.beat')].filter((b) => !b.classList.contains('beat-close'))
  beats.forEach((beat, i) => {
    const x = sides[i % 2 === 0 ? 0 : 1]
    const y0 = pageTop(beat) + CROSS_PAD
    const y1 = pageTop(beat) + beat.offsetHeight - CROSS_PAD
    points.push([x, y0])
    // Long margin runs sway gently inside the margin, so the plane glides instead of diving.
    const swings = Math.floor((y1 - y0) / SWAY_EVERY)
    for (let k = 1; k <= swings; k++) {
      points.push([x + (k % 2 === 1 ? 1 : -1) * margin * 0.28, y0 + ((y1 - y0) * k) / (swings + 1)])
    }
    points.push([x, y1])
  })
  const close = main.querySelector<HTMLElement>('section.beat-close')
  const runway = main.querySelector<HTMLElement>('.close-target')
  const deadline = main.querySelector<HTMLElement>('.close-target .is-deadline')
  if (!close || !runway || !deadline) return null
  const strip = runway.getBoundingClientRect()
  const box = deadline.getBoundingClientRect()
  const boxTop = box.top + window.scrollY - mainTop
  points.push([sides[0], pageTop(close) + CROSS_PAD], [strip.left - 140, boxTop - 90], [box.left - 50, boxTop + box.height / 2 - 6])
  points.sort((a, b) => a[1] - b[1])

  sampler.setAttribute('d', flightPath(points))
  const total = sampler.getTotalLength()
  const count = Math.max(2, Math.ceil(total / STEP) + 1)
  const xs = new Float32Array(count)
  const ys = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const p = sampler.getPointAtLength(Math.min(total, i * STEP))
    xs[i] = p.x
    ys[i] = p.y
  }
  return { xs, ys, start, mainTop, landingY: ys[count - 1] as number }
}

/** Index (fractional) of the first sample at or below page height y; the samples only go down. */
function indexAtY(ys: Float32Array, y: number): number {
  let lo = 0
  let hi = ys.length - 1
  if (y <= (ys[0] as number)) return 0
  if (y >= (ys[hi] as number)) return hi
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if ((ys[mid] as number) < y) lo = mid
    else hi = mid
  }
  const a = ys[lo] as number
  const b = ys[hi] as number
  return lo + (b > a ? (y - a) / (b - a) : 0)
}

function ScrollPlaneLayer() {
  const svgRef = useRef<SVGSVGElement>(null)
  const samplerRef = useRef<SVGPathElement>(null)
  const trailRef = useRef<SVGPolylineElement>(null)
  const craftRef = useRef<SVGGElement>(null)
  const bodyRef = useRef<SVGPolygonElement>(null)
  const decorRef = useRef<SVGGElement>(null)
  const creaseRef = useRef<SVGGElement>(null)
  const wingRef = useRef<SVGPathElement>(null)

  useEffect(() => {
    const svg = svgRef.current
    const sampler = samplerRef.current
    const main = svg?.closest('main')
    if (!svg || !sampler || !main) return
    let flight: Flight | null = null
    let frame = 0
    let heading = 1
    let landedTarget: Element | null = null

    const render = () => {
      frame = 0
      if (!flight) return
      const body = bodyRef.current
      const craft = craftRef.current
      const trail = trailRef.current
      if (!body || !craft || !trail) return
      const scroll = window.scrollY
      const shift = flight.mainTop - scroll
      const fold = Math.min(1, scroll / FOLD_PX)

      if (fold < 1) {
        const i = Math.min(2, Math.floor(fold * 3))
        const local = fold * 3 - i
        body.setAttribute('points', blend(SHAPES[i] as Point[], SHAPES[i + 1] as Point[], ease(local)))
        decorRef.current?.setAttribute('opacity', String(i === 0 ? 1 - local : 0))
        creaseRef.current?.setAttribute('opacity', String(i === 0 ? local : i === 1 ? 1 : 1 - local))
        wingRef.current?.setAttribute('opacity', String(i === 2 ? local : 0))
        craft.setAttribute('transform', `translate(${flight.start[0]} ${flight.start[1] + shift}) scale(${1 - fold * 0.4})`)
        trail.setAttribute('points', '')
        landedTarget?.classList.remove('landed')
        return
      }

      // Over the last screen of scrolling the tracking line slides down, so the landing is always
      // reached at the bottom of the page whatever the window height.
      const view = window.innerHeight
      const maxScroll = document.documentElement.scrollHeight - view
      let line = view * VIEW_LINE
      const landingOnScreen = flight.landingY + flight.mainTop - maxScroll
      if (landingOnScreen > line) line += (landingOnScreen - line) * Math.min(1, Math.max(0, (scroll - (maxScroll - view)) / view))

      const { xs, ys } = flight
      const at = indexAtY(ys, scroll + line - flight.mainTop)
      const i = Math.floor(at)
      const t = at - i
      const j = Math.min(xs.length - 1, i + 1)
      const x = (xs[i] as number) + ((xs[j] as number) - (xs[i] as number)) * t
      const y = (ys[i] as number) + ((ys[j] as number) - (ys[i] as number)) * t
      const k0 = Math.max(0, i - 2)
      const k1 = Math.min(xs.length - 1, i + 3)
      const dx = (xs[k1] as number) - (xs[k0] as number)
      const dy = (ys[k1] as number) - (ys[k0] as number)
      // A paper plane glides: it faces the way it drifts and never tips past a steep dive.
      if (Math.abs(dx) > 0.4) heading = Math.sign(dx)
      const dive = Math.min(MAX_DIVE_DEG, Math.max(-15, (Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI))
      body.setAttribute('points', asPoints(PLANE))
      decorRef.current?.setAttribute('opacity', '0')
      creaseRef.current?.setAttribute('opacity', '0')
      wingRef.current?.setAttribute('opacity', '1')
      craft.setAttribute(
        'transform',
        `translate(${x.toFixed(1)} ${(y + shift).toFixed(1)}) rotate(${(heading > 0 ? dive : -dive).toFixed(1)}) scale(${heading * FLIGHT_SCALE} ${FLIGHT_SCALE})`,
      )

      // Only the part of the trail that is on screen is drawn; the dash offset is anchored to the
      // path length so the dashes stay put instead of crawling as the window moves.
      const from = Math.min(i, indexAtY(ys, scroll - flight.mainTop - 40) | 0)
      const pts: string[] = []
      for (let k = from; k <= i; k++) pts.push(`${(xs[k] as number).toFixed(1)},${((ys[k] as number) + shift).toFixed(1)}`)
      pts.push(`${x.toFixed(1)},${(y + shift).toFixed(1)}`)
      trail.setAttribute('points', pts.join(' '))
      trail.style.strokeDashoffset = String(-from * STEP)
      landedTarget?.classList.toggle('landed', at >= xs.length - 1.5)
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(render)
    }
    const replan = () => {
      flight = planFlight(main as HTMLElement, sampler)
      landedTarget = main.querySelector('.close-target')
      schedule()
    }

    replan()
    // Re-plan only when the page height really changes (answers appearing, fonts, resizing).
    let lastHeight = (main as HTMLElement).offsetHeight
    const observer = new ResizeObserver(() => {
      const h = (main as HTMLElement).offsetHeight
      if (Math.abs(h - lastHeight) > 1) {
        lastHeight = h
        replan()
      }
    })
    observer.observe(main)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', replan)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', replan)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="scroll-plane" aria-hidden="true">
      <svg ref={svgRef} width="100%" height="100%">
        <path ref={samplerRef} d="M0 0" fill="none" stroke="none" />
        <polyline ref={trailRef} className="scroll-plane-trail" points="" />
        <g ref={craftRef}>
          <polygon ref={bodyRef} className="paper" points={asPoints(SHAPES[0] as Point[])} />
          <g ref={decorRef}>
            <path className="ink thin" d="M-42 -58h60M-42 -44h84M-42 -30h70" />
            {[0, 1, 2].flatMap((row) =>
              [0, 1, 2].map((col) => (
                <rect
                  key={`${row}-${col}`}
                  x={-22 + col * 17}
                  y={row * 17}
                  width="10"
                  height="10"
                  rx="1.5"
                  className={row === 1 && col === 2 ? 'sheet-deadline' : 'sheet-day'}
                />
              )),
            )}
          </g>
          <g ref={creaseRef} opacity="0">
            <path className="crease" d="M0 -80V80" />
            <path className="crease" d="M-60 -20L0 -80L60 -20" />
          </g>
          <path ref={wingRef} className="ink" d="M78 0L-52 4" opacity="0" />
        </g>
      </svg>
    </div>
  )
}
