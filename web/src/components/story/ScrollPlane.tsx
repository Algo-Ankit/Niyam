/**
 * ScrollPlane: the paper plane that carries the story down the page. Story beats 1 to 9.
 * A miniature Niyam student work record (the same card language as the question box) rests beside
 * the hero among a few drifting clouds. Over the first 240px of scrolling it folds: two corner
 * folds with creases, the dart, the plane. The plane then glides down the side margins, crossing
 * the page only in the quiet band between beats, and touches down on the deadline square of the
 * Close beat: your work record folds into a plane and carries your deadline.
 *
 * Performance:
 * - The flight is planned once (and again only when the page changes size) into a lookup table of
 *   points, headings and dive angles, so a frame is a binary search plus interpolation.
 * - The plane and its shadow are two small, separately composited boxes moved with translate3d:
 *   after the fold their pixels never change, so a scroll frame repaints nothing but the trail.
 * - The plane's progress follows the scroll through a critically damped spring, so it trails
 *   Lenis smoothly, settles without overshoot, and the frame loop stops once it has settled.
 * - While Lenis animates the page the plane is drawn inside Lenis's own frame (onSmoothScroll),
 *   so plane and page always move in the same frame and never shimmer against each other.
 *
 * - The clouds (Clouds.tsx) live in the same fixed layer and follow the hero up the page by one
 *   transform per frame; once the hero has scrolled away they are hidden and their drift pauses.
 *
 * Wide screens only (1320px and up, so the margins always hold the plane clear of the text), and
 * never under reduced motion: there the hero and Close show the self contained PlaneScene instead,
 * so no content depends on this layer.
 * DOM it reads (owned elsewhere): 'header.hero', 'section.beat', 'section.beat-close',
 * '.close-target' (runway) and '.close-target .is-deadline'; it toggles 'landed' on
 * '.close-target'. No props.
 */
import { useReducedMotion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'

import { isSmoothScrolling, onSmoothScroll } from '../../lib/useSmoothScroll'
import { Clouds } from './Clouds'
import { PLANE_POSE, PaperCraft, SHEET_POSE, applyPose, ease, foldPose, useCraftRefs } from './PlaneScene'

const FOLD_PX = 240
// Each fold moves over the first 85% of its third of the fold scroll and holds for the rest.
const FOLD_MOVE = 0.85
const VIEW_LINE = 0.55
// Matches .wrap: the page max width plus its side padding, and the padding inside it.
const CONTENT_MAX = 1168
const WRAP_PAD = 20
// Furthest the flight lane sits from the text edge on very wide screens.
const LANE_INSET = 130
const PLANE_LEN = 144
// The card is 156 units wide; it rests beside the hero stage, a centred column 880px wide.
const CARD_W = 156
const HERO_HALF = 440
// The clouds follow the hero up the page a little slower than the page itself, for depth.
const CLOUD_PARALLAX = 0.85
const CROSS_PAD = 80
const SWAY_EVERY = 420
const CROSS_MIN_DX = 120
const MAX_DIVE_DEG = 50
const STEP = 6
const START_RAMP = 30
const APPROACH = 48
const HALF_BOX = 120
const SMOOTH_TIME = 0.06
const LAND_SMOOTH_TIME = 0.22

type Point = [number, number]

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smoothstep = (t: number) => t * t * (3 - 2 * t)
const get = (a: Float32Array, i: number) => a[i] ?? 0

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
  // Below 1320px the side margins are too narrow to fly in without brushing content.
  const wide = useMediaQuery('(min-width: 1320px)')
  if (reduce || !wide) return null
  return <ScrollPlaneLayer />
}

interface Flight {
  /** Samples every STEP px of arc length, in document coordinates, y never decreasing. */
  xs: Float32Array
  ys: Float32Array
  dives: Float32Array
  heads: Float32Array
  /** Card position on screen at scroll 0, and its size before it folds. */
  x0: number
  y0: number
  sheetScale: number
  flightScale: number
  view: number
  line: number
  maxScroll: number
}

function boxFilter(src: Float32Array, radius: number): Float32Array {
  const n = src.length
  const prefix = new Float64Array(n + 1)
  for (let i = 0; i < n; i++) prefix[i + 1] = (prefix[i] ?? 0) + get(src, i)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - radius)
    const b = Math.min(n - 1, i + radius)
    out[i] = ((prefix[b + 1] ?? 0) - (prefix[a] ?? 0)) / (b - a + 1)
  }
  return out
}

/**
 * Samples the flight through `points` (sorted top to bottom) every STEP px of arc length. Each
 * segment leaves and arrives vertically, so the curve never doubles back upward (the lookup
 * depends on that); the touchdown segment levels out so the plane lands nose first.
 */
function sampleFlight(points: Point[]) {
  const xs: number[] = []
  const ys: number[] = []
  const hints: number[] = []
  const first = points[0] as Point
  xs.push(first[0])
  ys.push(first[1])
  hints.push(0)
  let carry = 0
  for (let s = 0; s < points.length - 1; s++) {
    const [x1, y1] = points[s] as Point
    const [x2, y2] = points[s + 1] as Point
    const last = s === points.length - 2
    const c1: Point = [x1, y1 + (y2 - y1) * (last ? 0.6 : 0.5)]
    const c2: Point = last ? [x2 - (x2 - x1) * 0.5, y2] : [x2, y2 - (y2 - y1) / 2]
    // Only a real crossing turns the plane around; small sways keep its heading.
    const hint = Math.abs(x2 - x1) > CROSS_MIN_DX ? Math.sign(x2 - x1) : 0
    const steps = Math.ceil((Math.abs(x2 - x1) + Math.abs(y2 - y1)) / 2) + 8
    let px = x1
    let py = y1
    for (let k = 1; k <= steps; k++) {
      const t = k / steps
      const u = 1 - t
      const qx = u * u * u * x1 + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * x2
      const qy = u * u * u * y1 + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * y2
      let len = Math.hypot(qx - px, qy - py)
      while (len > 0 && carry + len >= STEP) {
        const r = (STEP - carry) / len
        px += (qx - px) * r
        py += (qy - py) * r
        len -= STEP - carry
        carry = 0
        xs.push(px)
        ys.push(py)
        hints.push(hint)
      }
      carry += len
      px = qx
      py = qy
    }
  }
  const end = points[points.length - 1] as Point
  if (carry > 0.01) {
    xs.push(end[0])
    ys.push(end[1])
    hints.push(hints[hints.length - 1] ?? 0)
  }
  return { xs, ys, hints }
}

function planFlight(main: HTMLElement): Flight | null {
  const close = main.querySelector<HTMLElement>('section.beat-close')
  const runway = main.querySelector<HTMLElement>('.close-target')
  const deadline = main.querySelector<HTMLElement>('.close-target .is-deadline')
  if (!close || !runway || !deadline) return null
  const scroll = window.scrollY
  const view = window.innerHeight
  const width = document.documentElement.clientWidth
  const docTop = (el: Element) => el.getBoundingClientRect().top + scroll
  const strip = runway.getBoundingClientRect()
  const box = deadline.getBoundingClientRect()
  if (box.width === 0) return null

  // Lanes sit in the free margin beside the text, never further than LANE_INSET from it, and the
  // plane shrinks a little on narrower wide screens so it stays in its lane.
  const free = Math.max(0, (width - CONTENT_MAX) / 2) + WRAP_PAD
  const flightScale = clamp((free - 16) / PLANE_LEN, 0.4, 0.62)
  const span = PLANE_LEN * flightScale
  const lane = Math.max(free / 2, free - LANE_INSET, span / 2 + 8)
  const sides = [lane, width - lane] as const
  const sway = clamp(free / 2 - span / 2 - 6, 0, 56)

  // The card rests to the right of the centred hero stage, in whatever room is left there.
  const room = Math.max(0, width / 2 - HERO_HALF)
  const sheetScale = clamp((room - 40) / CARD_W, 0.72, 1.05)
  const x0 = width / 2 + HERO_HALF + Math.min(room / 2, 190)
  const line = view * VIEW_LINE

  const points: Point[] = [[x0, FOLD_PX + line]]
  const push = (x: number, y: number) => {
    const prev = points[points.length - 1] as Point
    if (y > prev[1] + 1) points.push([x, y])
  }
  // Keep to the current lane until just above the next beat, so a crossing never cuts through
  // content (answers can make the gap below the hero very tall).
  const holdLane = (x: number, y: number) => {
    const prev = points[points.length - 1] as Point
    if (Math.abs(prev[0] - x) > 1) push(prev[0], y - 2 * CROSS_PAD)
  }

  const hero = main.querySelector<HTMLElement>('header.hero')
  if (hero) push(sides[1], docTop(hero) + hero.offsetHeight - CROSS_PAD)
  const beats = [...main.querySelectorAll<HTMLElement>('section.beat')].filter((b) => !b.classList.contains('beat-close'))
  beats.forEach((beat, i) => {
    // Lanes alternate counted back from the Close beat, so the last one is always on the left
    // and the plane approaches the runway facing the way it lands.
    const x = sides[(beats.length - 1 - i) % 2 === 0 ? 0 : 1]
    const y0 = docTop(beat) + CROSS_PAD
    const y1 = docTop(beat) + beat.offsetHeight - CROSS_PAD
    holdLane(x, y0)
    push(x, y0)
    const swings = sway > 0 ? Math.floor((y1 - y0) / SWAY_EVERY) : 0
    for (let k = 1; k <= swings; k++) push(x + (k % 2 === 1 ? 1 : -1) * sway, y0 + ((y1 - y0) * k) / (swings + 1))
    push(x, y1)
  })

  // Approach: cross above the Close copy into the runway column, drop down beside the runway,
  // then level off over the days and touch down with the nose on the deadline square.
  const closeTop = docTop(close)
  const approachX = strip.left - 30
  const landX = box.left + box.width * 0.45 - 80 * flightScale
  const landY = box.top + scroll + box.height / 2 - 4
  const prev = points[points.length - 1] as Point
  if (Math.abs(prev[0] - approachX) > 1) push(prev[0], closeTop - CROSS_PAD)
  push(approachX, closeTop + CROSS_PAD)
  push(approachX + 12, landY - 80)
  const tail = points[points.length - 1] as Point
  points.push([landX, Math.max(landY, tail[1] + 2)])

  const { xs, ys, hints } = sampleFlight(points)
  const n = xs.length
  const rawHead = new Float32Array(n)
  let heading = 1
  for (let i = 0; i < n; i++) {
    const hint = hints[i] ?? 0
    if (hint !== 0) heading = hint
    rawHead[i] = heading
  }
  const rawDive = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const k0 = Math.max(0, i - 3)
    const k1 = Math.min(n - 1, i + 3)
    const dx = (xs[k1] ?? 0) - (xs[k0] ?? 0)
    const dy = (ys[k1] ?? 0) - (ys[k0] ?? 0)
    // A paper plane glides: it faces the way it drifts and never tips past a steep dive.
    rawDive[i] = clamp((Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI, -12, MAX_DIVE_DEG)
  }
  const heads = boxFilter(rawHead, 8)
  const dives = boxFilter(rawDive, 6)
  for (let i = 0; i < n; i++) {
    // Shape the turn so the plane spends little time edge on, then ease out of the fold pose
    // (level, facing right) over the first samples so the fold hands over to the flight without a snap.
    const h = 2 * smoothstep((get(heads, i) + 1) / 2) - 1
    const w = i < START_RAMP ? smoothstep(i / START_RAMP) : 1
    heads[i] = lerp(1, h, w)
    dives[i] = lerp(0, get(dives, i), w)
  }
  // The last samples hold the touchdown attitude exactly: facing the deadline.
  for (let i = Math.max(0, n - 4); i < n; i++) heads[i] = 1

  return {
    xs: Float32Array.from(xs),
    ys: Float32Array.from(ys),
    dives,
    heads,
    x0,
    y0: view * 0.5,
    sheetScale,
    flightScale,
    view,
    line,
    maxScroll: Math.max(0, document.documentElement.scrollHeight - view),
  }
}

/** Index (fractional) of the first sample at or below document height y; the samples only go down. */
function indexAtY(ys: Float32Array, y: number): number {
  let lo = 0
  let hi = ys.length - 1
  if (y <= get(ys, 0)) return 0
  if (y >= get(ys, hi)) return hi
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (get(ys, mid) < y) lo = mid
    else hi = mid
  }
  const a = get(ys, lo)
  const b = get(ys, hi)
  return lo + (b > a ? (y - a) / (b - a) : 0)
}

const px = (n: number) => `${n.toFixed(2)}px`

function ScrollPlaneLayer() {
  const rootRef = useRef<HTMLDivElement>(null)
  const trailRef = useRef<SVGPolylineElement>(null)
  const craftRef = useRef<HTMLDivElement>(null)
  const craftScaleRef = useRef<SVGGElement>(null)
  const shadowRef = useRef<HTMLDivElement>(null)
  const shadowScaleRef = useRef<SVGGElement>(null)
  const shadowBodyRef = useRef<SVGPathElement>(null)
  const cloudsRef = useRef<HTMLDivElement>(null)
  const refs = useCraftRefs()
  const fadeId = `plane-fade-${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  useEffect(() => {
    const root = rootRef.current
    const main = root?.closest('main')
    if (!root || !main) return
    let flight: Flight | null = null
    let target: Element | null = null
    let landed = false
    // Spring state: `smooth` is the scroll position the plane is drawn for.
    let smooth = window.scrollY
    let velocity = 0
    let approach = 0
    let last = 0
    let frame = 0
    let planFrame = 0
    let disposed = false
    // Last written values, so an unchanged frame writes nothing to the DOM.
    let poseKey = ''
    let scaleKey = ''
    let craftKey = ''
    let trailKey = ''
    let cloudKey = ''
    let cloudsOff = false

    const setLanded = (next: boolean) => {
      if (next === landed) return
      landed = next
      target?.classList.toggle('landed', next)
    }

    // The clouds belong to the hero: they rise with it, then hide and stop drifting once it has
    // scrolled out of view.
    const renderClouds = (actual: number) => {
      const clouds = cloudsRef.current
      if (!clouds) return
      const shift = actual * CLOUD_PARALLAX
      const off = shift > window.innerHeight
      if (off !== cloudsOff) {
        cloudsOff = off
        clouds.classList.toggle('is-off', off)
      }
      if (off) return
      const transform = `translate3d(0, ${px(-shift)}, 0)`
      if (transform !== cloudKey) {
        cloudKey = transform
        clouds.style.transform = transform
      }
    }

    const render = (actual: number) => {
      renderClouds(actual)
      const f = flight
      const craft = craftRef.current
      const shadow = shadowRef.current
      const trail = trailRef.current
      if (!f || !craft || !shadow || !trail) return
      const s = smooth
      const fold = clamp(s / FOLD_PX, 0, 1)
      let x: number
      let y: number
      let dive: number
      let head: number
      let scale: number
      let lift: number
      let trailPoints = ''

      if (fold < 1) {
        // Each fold takes the first part of its third of the scroll and holds for the rest, so
        // every step can be read before the next one starts.
        const p = fold * 3
        const step = Math.min(2, Math.floor(p))
        const local = clamp((p - step) / FOLD_MOVE, 0, 1)
        const key = `${step}:${local.toFixed(3)}`
        if (key !== poseKey) {
          poseKey = key
          const pose = foldPose(step, local)
          applyPose(refs, pose)
          shadowBodyRef.current?.setAttribute('d', pose.body)
        }
        const e = ease(fold)
        x = f.x0
        // The card lifts off the page: it drifts from rest toward the tracking line, and any lag
        // of the spring carries over so the hand over to the flight below is continuous.
        y = lerp(f.y0, f.line, e) + (s - actual)
        dive = lerp(-6, 0, e)
        head = 1
        scale = lerp(f.sheetScale, f.flightScale, e)
        lift = e
        approach = 0
        setLanded(false)
      } else {
        if (poseKey !== 'plane') {
          poseKey = 'plane'
          applyPose(refs, PLANE_POSE)
          shadowBodyRef.current?.setAttribute('d', PLANE_POSE.body)
        }
        // Over the last screen of scrolling the tracking line slides down, so the landing is always
        // reached at the bottom of the page whatever the window height.
        const { xs, ys } = f
        const n = xs.length
        let line = f.line
        const landingOnScreen = get(ys, n - 1) - f.maxScroll
        if (landingOnScreen > line) line += (landingOnScreen - line) * clamp((s - (f.maxScroll - f.view)) / f.view, 0, 1)
        const at = indexAtY(ys, s + line)
        const i = Math.floor(at)
        const j = Math.min(n - 1, i + 1)
        const t = at - i
        x = lerp(get(xs, i), get(xs, j), t)
        y = lerp(get(ys, i), get(ys, j), t) - actual
        dive = lerp(get(f.dives, i), get(f.dives, j), t)
        head = lerp(get(f.heads, i), get(f.heads, j), t)
        scale = f.flightScale
        approach = smoothstep(clamp(1 - (n - 1 - at) / APPROACH, 0, 1))
        lift = 1 - approach

        // Only the part of the trail that is on screen is drawn, every second sample. Starting on
        // an even sample keeps the dot pattern anchored to the path instead of crawling.
        const from = Math.floor(indexAtY(ys, actual - 24)) & ~1
        if (i > from) {
          const parts: string[] = []
          for (let k = from; k <= i; k += 2) parts.push(`${get(xs, k).toFixed(1)},${(get(ys, k) - actual).toFixed(1)}`)
          parts.push(`${x.toFixed(1)},${y.toFixed(1)}`)
          trailPoints = parts.join(' ')
        }
        setLanded(at >= n - 1.5)
      }

      const scaleAttr = `scale(${scale.toFixed(4)})`
      if (scaleAttr !== scaleKey) {
        scaleKey = scaleAttr
        craftScaleRef.current?.setAttribute('transform', scaleAttr)
        shadowScaleRef.current?.setAttribute('transform', scaleAttr)
      }
      // The shadow is the same silhouette offset down and right: the further it sits from the
      // plane, the higher the plane reads above the page. It closes in as the plane touches down.
      const ox = lerp(2, 12, lift)
      const oy = lerp(3, 22, lift)
      const turn = `scale(${head.toFixed(3)}, 1) rotate(${dive.toFixed(2)}deg)`
      const craftTransform = `translate3d(${px(x - HALF_BOX)}, ${px(y - HALF_BOX)}, 0) ${turn}`
      if (craftTransform !== craftKey) {
        craftKey = craftTransform
        craft.style.transform = craftTransform
        shadow.style.transform = `translate3d(${px(x - HALF_BOX + ox)}, ${px(y - HALF_BOX + oy)}, 0) ${turn}`
      }
      if (trailPoints !== trailKey) {
        trailKey = trailPoints
        trail.setAttribute('points', trailPoints)
      }
    }

    // Critically damped spring toward the real scroll position: no overshoot, no jitter, and a
    // little more give on the final approach so the touchdown reads as a glide.
    const advance = (now: number) => {
      const dt = last > 0 ? clamp((now - last) / 1000, 0, 0.064) : 1 / 60
      last = now
      const goal = window.scrollY
      const omega = 2 / lerp(SMOOTH_TIME, LAND_SMOOTH_TIME, approach)
      const k = omega * dt
      const decay = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k)
      const maxLag = window.innerHeight * 0.35
      const change = clamp(smooth - goal, -maxLag, maxLag)
      const temp = (velocity + omega * change) * dt
      velocity = (velocity - omega * temp) * decay
      let next = goal + (change + temp) * decay
      if (goal - smooth > 0 === next > goal) {
        next = goal
        velocity = 0
      }
      smooth = next
      const settled = Math.abs(smooth - goal) < 0.05 && Math.abs(velocity) < 2
      if (settled) {
        smooth = goal
        velocity = 0
      }
      render(goal)
      return settled
    }

    const loop = (now: number) => {
      frame = 0
      // While Lenis animates the page it calls us from inside its own frame (below).
      if (isSmoothScrolling()) return
      if (!advance(now)) frame = requestAnimationFrame(loop)
      else last = 0
    }
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(loop)
    }
    const offSmooth = onSmoothScroll(({ smoothing, time }) => {
      if (smoothing) advance(time)
      else wake()
    })

    const replan = () => {
      planFrame = 0
      target?.classList.remove('landed')
      landed = false
      target = main.querySelector('.close-target')
      flight = planFlight(main)
      poseKey = ''
      scaleKey = ''
      craftKey = ''
      root.classList.toggle('is-ready', flight !== null)
      render(window.scrollY)
    }
    const queueReplan = () => {
      if (!disposed && !planFrame) planFrame = requestAnimationFrame(replan)
    }

    replan()
    // Re-plan only when the layout really changes (answers appearing, fonts, resizing).
    let sizeKey = ''
    const observer = new ResizeObserver(() => {
      const key = `${main.offsetHeight}:${document.body.offsetHeight}:${window.innerWidth}`
      if (key !== sizeKey) {
        sizeKey = key
        queueReplan()
      }
    })
    observer.observe(main)
    observer.observe(document.body)
    void document.fonts?.ready.then(queueReplan)
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('resize', queueReplan)
    return () => {
      offSmooth()
      observer.disconnect()
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', queueReplan)
      if (frame) cancelAnimationFrame(frame)
      if (planFrame) cancelAnimationFrame(planFrame)
      disposed = true
      target?.classList.remove('landed')
    }
    // `refs` holds ref objects that are stable for the life of the layer.
  }, [])

  const box = `${-HALF_BOX} ${-HALF_BOX} ${2 * HALF_BOX} ${2 * HALF_BOX}`
  return (
    <div ref={rootRef} className="scroll-plane" aria-hidden="true">
      <Clouds ref={cloudsRef} />
      <svg className="scroll-plane-trail" width="100%" height="100%">
        <defs>
          {/* Fixed to the viewport: the trail fades out as it scrolls toward the top edge. */}
          <linearGradient id={fadeId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="50%">
            <stop offset="0" className="scroll-plane-fade" stopOpacity="0" />
            <stop offset="1" className="scroll-plane-fade" stopOpacity="0.8" />
          </linearGradient>
        </defs>
        <polyline ref={trailRef} points="" stroke={`url(#${fadeId})`} />
      </svg>
      <div ref={shadowRef} className="scroll-plane-box scroll-plane-shadow">
        <svg viewBox={box} width={2 * HALF_BOX} height={2 * HALF_BOX}>
          <g ref={shadowScaleRef}>
            <path ref={shadowBodyRef} d={SHEET_POSE.body} />
          </g>
        </svg>
      </div>
      <div ref={craftRef} className="scroll-plane-box scroll-plane-craft">
        <svg viewBox={box} width={2 * HALF_BOX} height={2 * HALF_BOX}>
          <g ref={craftScaleRef}>
            <PaperCraft refs={refs} pose={SHEET_POSE} />
          </g>
        </svg>
      </div>
    </div>
  )
}
