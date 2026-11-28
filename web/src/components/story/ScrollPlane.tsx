/**
 * ScrollPlane: the paper plane that carries the story down the page. Story beats 1 to 8.
 * The sheet of dates sits beside the hero and folds as the reader starts scrolling (read,
 * computed, cited and checked), then flies along a dashed trail that weaves between the beats,
 * always near the middle of the viewport, and lands on the deadline square in the Close beat.
 *
 * Wide screens only, and never under reduced motion: there the hero and Close show the self
 * contained PlaneScene instead, so no content depends on this layer. It sits behind the page
 * content (z-index) and ignores the pointer. No data contract.
 */
import { useReducedMotion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { SHAPES, asPoints, blend, ease, type Point } from './PlaneScene'

const FOLD_PX = 300
const CONTENT_MAX = 1168
const CROSS_PAD = 56
const SWAY_EVERY = 420
const MAX_DIVE_DEG = 60
const FLIGHT_SCALE = 0.6
const VIEW_LINE = 0.55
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

interface Geometry {
  width: number
  height: number
  d: string
  start: Point
}

/**
 * A smooth path through points sorted top to bottom. Every segment leaves and arrives vertically,
 * so joins are smooth, the curve never doubles back upward (the scroll lookup depends on that),
 * and it never swings outside the x range of its own points.
 */
function smoothPath(points: Point[], levelLanding: boolean): string {
  const first = points[0] as Point
  let d = `M${first[0].toFixed(1)} ${first[1].toFixed(1)}`
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i] as Point
    const [x2, y2] = points[i + 1] as Point
    if (levelLanding && i === points.length - 2) {
      // The touchdown segment levels out horizontally, so the plane lands nose first.
      const run = (x2 - x1) / 2
      d += ` C${(x1 + run).toFixed(1)} ${y1.toFixed(1)} ${(x2 - run).toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`
      continue
    }
    const bend = (y2 - y1) / 2
    d += ` C${x1.toFixed(1)} ${(y1 + bend).toFixed(1)} ${x2.toFixed(1)} ${(y2 - bend).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`
  }
  return d
}

function ScrollPlaneLayer() {
  const rootRef = useRef<HTMLDivElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const revealRef = useRef<SVGPathElement>(null)
  const craftRef = useRef<SVGGElement>(null)
  const bodyRef = useRef<SVGPolygonElement>(null)
  const decorRef = useRef<SVGGElement>(null)
  const creaseRef = useRef<SVGGElement>(null)
  const wingRef = useRef<SVGPathElement>(null)
  const noiseRef = useRef<SVGFETurbulenceElement>(null)
  const [geo, setGeo] = useState<Geometry | null>(null)

  // Builds the flight path from where the beats actually are, and rebuilds it whenever the page
  // height changes (answers appearing, fonts loading, resizing).
  useLayoutEffect(() => {
    const root = rootRef.current
    const main = root?.parentElement
    if (!root || !main) return
    const measure = () => {
      const mainTop = main.getBoundingClientRect().top + window.scrollY
      const width = main.clientWidth
      const height = main.offsetHeight
      const start: Point = [width * 0.84, FOLD_PX + window.innerHeight * VIEW_LINE - mainTop]
      const points: Point[] = [start]
      // The plane flies down the side margins and only crosses the page in the quiet band where
      // two beats meet, so it never passes behind a heading or a card.
      const content = Math.min(width, CONTENT_MAX)
      const margin = (width - content) / 2
      const sides = [margin / 2, width - margin / 2]
      const top = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY - mainTop
      const hero = main.querySelector<HTMLElement>('header.hero')
      if (hero) points.push([sides[1] as number, top(hero) + hero.offsetHeight - CROSS_PAD])
      const beats = [...main.querySelectorAll<HTMLElement>('section.beat')]
      beats.forEach((beat, i) => {
        if (beat.classList.contains('beat-close')) return
        const x = sides[i % 2 === 0 ? 0 : 1] as number
        const y0 = top(beat) + CROSS_PAD
        const y1 = top(beat) + beat.offsetHeight - CROSS_PAD
        points.push([x, y0])
        // Long margin runs sway gently inside the margin, so the plane glides instead of diving.
        const swings = Math.floor((y1 - y0) / SWAY_EVERY)
        for (let k = 1; k <= swings; k++) {
          const offset = (k % 2 === 1 ? 1 : -1) * margin * 0.28
          points.push([x + offset, y0 + ((y1 - y0) * k) / (swings + 1)])
        }
        points.push([x, y1])
      })
      const close = main.querySelector<HTMLElement>('section.beat-close')
      const runway = main.querySelector<HTMLElement>('.close-target')
      const target = main.querySelector<HTMLElement>('.close-target .is-deadline')
      if (close && runway && target) {
        const strip = runway.getBoundingClientRect()
        const box = target.getBoundingClientRect()
        const y = box.top + window.scrollY - mainTop
        // Enter from the left margin, line up over the runway of days, touch down on the deadline.
        points.push(
          [sides[0] as number, top(close) + CROSS_PAD],
          [strip.left - 140, y - 90],
          [box.left - 50, y + box.height / 2 - 6],
        )
      }
      points.sort((a, b) => a[1] - b[1])
      setGeo({ width, height, d: smoothPath(points, Boolean(target)), start })
    }
    measure()
    const observer = new ResizeObserver(() => measure())
    observer.observe(main)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  useEffect(() => {
    const path = pathRef.current
    const root = rootRef.current
    if (!geo || !path || !root) return
    const total = path.getTotalLength()
    const target = document.querySelector('.close-target')
    let frame = 0
    let heading = -1

    // Finds the point on the path at a given page height; the path only ever moves downward.
    const lengthAtY = (y: number) => {
      let lo = 0
      let hi = total
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2
        if (path.getPointAtLength(mid).y < y) lo = mid
        else hi = mid
      }
      return lo
    }

    const render = () => {
      frame = 0
      const scroll = window.scrollY
      const fold = Math.min(1, Math.max(0, scroll / FOLD_PX))
      const body = bodyRef.current
      const craft = craftRef.current
      if (!body || !craft) return
      let length = 0
      if (fold < 1) {
        const i = Math.min(2, Math.floor(fold * 3))
        const local = fold * 3 - i
        body.setAttribute('points', blend(SHAPES[i] as Point[], SHAPES[i + 1] as Point[], ease(local)))
        decorRef.current?.setAttribute('opacity', String(i === 0 ? 1 - local : 0))
        creaseRef.current?.setAttribute('opacity', String(i === 0 ? local : i === 1 ? 1 : 1 - local))
        wingRef.current?.setAttribute('opacity', String(i === 2 ? local : 0))
        craft.setAttribute('transform', `translate(${geo.start[0]} ${geo.start[1]}) scale(${(1 - fold * 0.4).toFixed(3)})`)
      } else {
        const mainTop = (root.parentElement?.getBoundingClientRect().top ?? 0) + scroll
        // Over the last screen of scrolling the tracking line slides down, so the landing point
        // is always reached at the bottom of the page whatever the window height.
        const view = window.innerHeight
        const maxScroll = document.documentElement.scrollHeight - view
        const landing = path.getPointAtLength(total).y + mainTop - maxScroll
        let line = view * VIEW_LINE
        if (landing > line) line += (landing - line) * Math.min(1, Math.max(0, (scroll - (maxScroll - view)) / view))
        length = lengthAtY(scroll + line - mainTop)
        const p = path.getPointAtLength(Math.max(0, length - 1))
        const q = path.getPointAtLength(Math.min(total, length + 3))
        const dx = q.x - p.x
        // A paper plane glides: it faces the way it is drifting and never tips past a steep dive.
        if (Math.abs(dx) > 0.15) heading = Math.sign(dx)
        const dive = Math.min(MAX_DIVE_DEG, Math.max(-15, (Math.atan2(q.y - p.y, Math.abs(dx)) * 180) / Math.PI))
        const angle = heading > 0 ? dive : -dive
        body.setAttribute('points', asPoints(PLANE))
        decorRef.current?.setAttribute('opacity', '0')
        creaseRef.current?.setAttribute('opacity', '0')
        wingRef.current?.setAttribute('opacity', '1')
        const flip = heading > 0 ? FLIGHT_SCALE : -FLIGHT_SCALE
        craft.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${flip} ${FLIGHT_SCALE})`)
      }
      revealRef.current?.setAttribute('stroke-dasharray', `${length.toFixed(1)} ${total.toFixed(1)}`)
      target?.classList.toggle('landed', length >= total - 4)
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(render)
    }
    render()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [geo])

  // The ink "boils" (noise seed swaps) like hand drawn animation; paused when the tab is hidden.
  useEffect(() => {
    let seed = 1
    const timer = window.setInterval(() => {
      if (document.hidden) return
      seed = (seed % 4) + 1
      noiseRef.current?.setAttribute('seed', String(seed))
    }, 110)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div ref={rootRef} className="scroll-plane" aria-hidden="true">
      {geo && (
        <svg width={geo.width} height={geo.height} viewBox={`0 0 ${geo.width} ${geo.height}`}>
          <defs>
            <filter id="scroll-plane-rough" x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence ref={noiseRef} type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={1} result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale={3.5} xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <mask id="scroll-plane-reveal" maskUnits="userSpaceOnUse" x="0" y="0" width={geo.width} height={geo.height}>
              <path ref={revealRef} d={geo.d} fill="none" stroke="#fff" strokeWidth="8" strokeDasharray={`0 1`} />
            </mask>
          </defs>
          <path ref={pathRef} d={geo.d} fill="none" stroke="none" />
          <path className="scroll-plane-trail" d={geo.d} mask="url(#scroll-plane-reveal)" />
          <g ref={craftRef} filter="url(#scroll-plane-rough)" transform={`translate(${geo.start[0]} ${geo.start[1]})`}>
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
      )}
    </div>
  )
}
