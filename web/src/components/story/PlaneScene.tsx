/**
 * PlaneScene: the student work record that folds into a paper plane. Story beats 1 (Hook) and 8
 * (Close), and the 404 view.
 *
 * - variant "fold": a miniature Niyam work record card (top band, mark tile, field lines, machine
 *   readable strip, cobalt deadline stamp) gets its stamp, folds into a plane in a 900 ms sequence
 *   (two corner folds with creases, the dart, the plane), then glides off along a dotted trail.
 * - variant "land": the plane glides in and lands on the deadline square of a small grid of days.
 *
 * Plays once when it first scrolls into view and then rests. The animation writes SVG attributes
 * straight to a handful of small elements from requestAnimationFrame, runs only while playing,
 * pauses while the scene is off screen and stops when the scene is done. Under reduced motion it
 * renders the resting frame only.
 *
 * Props: { variant: 'fold' | 'land' }. Also exports the paper geometry and pose helpers that
 * ScrollPlane draws with (Point, SHAPES, ease, blend, asPoints, paperPath, foldPose, PaperCraft,
 * useCraftRefs, applyPose, SHEET_POSE, PLANE_POSE). No data contract: purely illustrative, and the
 * card shows no dates or numbers of its own.
 */
import { useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useId, useRef, useState, type RefObject } from 'react'

export type Point = [number, number]

/*
 * Every shape has six points so each fold is a straight point by point blend, all drawn with the
 * nose to the right: upper corner, nose, lower corner, lower tail, tail, upper tail.
 * 0: the card, 156 by 110 units (1.42 to 1, like a passport data page).
 * 1: both right corners folded to the centre line. 2: the dart. 3: the plane, 144 units long.
 */
export const SHAPES: Point[][] = [
  [[78, -55], [78, 0], [78, 55], [-78, 55], [-78, 0], [-78, -55]],
  [[23, -55], [78, 0], [23, 55], [-78, 55], [-78, 0], [-78, -55]],
  [[0, -22], [78, 0], [0, 22], [-78, 17], [-78, 0], [-78, -17]],
  [[-62, -30], [80, 0], [78, 2], [-54, 18], [-64, 8], [-46, -2]],
]

// Corner radius of the outline in each shape: a rounded card that sharpens as it folds.
const RADII = [5, 3, 2, 1.5]

// The upper flap through the first two folds: nose, the end of its crease, and the corner that
// turns over onto the card. The lower flap is its mirror image.
const FLAP_KEYS: Point[][] = [
  [[78, 0], [23, -55], [78, -55]],
  [[78, 0], [23, -55], [23, 0]],
  [[78, 0], [0, -22], [0, 0]],
]

// Where each diagonal crease ends on the upper edge (the lower one is mirrored), per fold.
const CREASE_KEYS: Point[] = [
  [23, -55],
  [23, -55],
  [0, -22],
]

export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
const smoothstep = (t: number) => t * t * (3 - 2 * t)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const num = (n: number) => String(Math.round(n * 100) / 100)

function blendPoints(from: Point[], to: Point[], t: number): Point[] {
  return from.map((p, i) => {
    const q = to[i] as Point
    return [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]
  })
}

export function blend(from: Point[], to: Point[], t: number): string {
  return blendPoints(from, to, t)
    .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
    .join(' ')
}

export const asPoints = (shape: Point[]) => shape.map((p) => p.join(',')).join(' ')

/**
 * A closed outline with every corner rounded by up to `radius` units (never more than half of
 * either edge, so sharp tips like the nose stay sharp). Straight through points are left alone.
 */
export function paperPath(points: Point[], radius: number): string {
  const n = points.length
  let d = ''
  for (let i = 0; i < n; i++) {
    const p = points[(i + n - 1) % n] as Point
    const v = points[i] as Point
    const q = points[(i + 1) % n] as Point
    const d1 = Math.hypot(p[0] - v[0], p[1] - v[1])
    const d2 = Math.hypot(q[0] - v[0], q[1] - v[1])
    const r = d1 < 0.01 || d2 < 0.01 ? 0 : Math.min(radius, d1 / 2, d2 / 2)
    const ax = r > 0 ? v[0] + ((p[0] - v[0]) / d1) * r : v[0]
    const ay = r > 0 ? v[1] + ((p[1] - v[1]) / d1) * r : v[1]
    const bx = r > 0 ? v[0] + ((q[0] - v[0]) / d2) * r : v[0]
    const by = r > 0 ? v[1] + ((q[1] - v[1]) / d2) * r : v[1]
    d += `${i === 0 ? 'M' : 'L'}${num(ax)} ${num(ay)}Q${num(v[0])} ${num(v[1])} ${num(bx)} ${num(by)}`
  }
  return `${d}Z`
}

const mirror = (shape: Point[]): Point[] => shape.map(([x, y]) => [x, -y])

/** Everything about the paper that changes while it folds. */
export interface FoldPose {
  body: string
  flaps: string
  flapOpacity: number
  /** The card face (band, mark tile, fields, strip, stamp), clipped to the body. */
  decor: number
  creases: string
  creaseOpacity: number
  /** The wing crease and the cobalt deadline mark the finished plane carries. */
  wing: number
  /** 0 before the deadline stamp lands, 1 once it is pressed. */
  stamp: number
}

/**
 * The paper part way through fold `step` (0, 1 or 2), `local` 0 to 1 within that step. Step 0
 * folds both right corners to the centre line, step 1 makes the dart, step 2 opens the plane.
 */
export function foldPose(step: number, local: number): FoldPose {
  const i = Math.min(2, Math.max(0, Math.floor(step)))
  const t = clamp01(local)
  const e = ease(t)
  const shape = blendPoints(SHAPES[i] as Point[], SHAPES[i + 1] as Point[], e)
  const flap =
    i === 2 ? (FLAP_KEYS[2] as Point[]) : blendPoints(FLAP_KEYS[i] as Point[], FLAP_KEYS[i + 1] as Point[], e)
  const from = CREASE_KEYS[i] as Point
  const to = (CREASE_KEYS[i + 1] ?? from) as Point
  const cx = lerp(from[0], to[0], e)
  const cy = lerp(from[1], to[1], e)
  const nose = shape[1] as Point
  const tail = shape[4] as Point
  const creases =
    `M${num(tail[0])} ${num(tail[1])}L${num(nose[0])} ${num(nose[1])}` +
    `M${num(cx)} ${num(cy)}L${num(nose[0])} ${num(nose[1])}L${num(cx)} ${num(-cy)}`
  return {
    body: paperPath(shape, lerp(RADII[i] as number, RADII[i + 1] as number, e)),
    flaps: paperPath(flap, 1) + paperPath(mirror(flap), 1),
    flapOpacity: i === 0 ? Math.min(1, t * 4) : i === 1 ? 1 : Math.max(0, 1 - t * 2.5),
    decor: i === 0 ? 1 : i === 1 ? 1 - e : 0,
    creases,
    creaseOpacity: i === 0 ? e : i === 1 ? 1 : 1 - e,
    wing: i === 2 ? e : 0,
    stamp: 1,
  }
}

export const SHEET_POSE = foldPose(0, 0)
export const PLANE_POSE = foldPose(2, 1)

export interface CraftRefs {
  body: RefObject<SVGPathElement | null>
  clip: RefObject<SVGPathElement | null>
  flaps: RefObject<SVGPathElement | null>
  decor: RefObject<SVGGElement | null>
  stamp: RefObject<SVGGElement | null>
  creases: RefObject<SVGPathElement | null>
  wing: RefObject<SVGGElement | null>
}

export function useCraftRefs(): CraftRefs {
  return {
    body: useRef<SVGPathElement>(null),
    clip: useRef<SVGPathElement>(null),
    flaps: useRef<SVGPathElement>(null),
    decor: useRef<SVGGElement>(null),
    stamp: useRef<SVGGElement>(null),
    creases: useRef<SVGPathElement>(null),
    wing: useRef<SVGGElement>(null),
  }
}

// The stamp lands with a quick press: 1.15 down to 1 while it fades in.
const stampTransform = (s: number) => `translate(52 -7) rotate(-12) scale(${num(lerp(1.15, 1, s))})`

/** Writes a pose straight to the drawing: no React render per animation frame. */
export function applyPose(refs: CraftRefs, pose: FoldPose): void {
  refs.body.current?.setAttribute('d', pose.body)
  refs.clip.current?.setAttribute('d', pose.body)
  refs.flaps.current?.setAttribute('d', pose.flaps)
  refs.flaps.current?.setAttribute('opacity', num(pose.flapOpacity))
  refs.decor.current?.setAttribute('opacity', num(pose.decor))
  refs.stamp.current?.setAttribute('transform', stampTransform(pose.stamp))
  refs.stamp.current?.setAttribute('opacity', num(Math.min(1, pose.stamp * 2)))
  refs.creases.current?.setAttribute('d', pose.creases)
  refs.creases.current?.setAttribute('opacity', num(pose.creaseOpacity))
  refs.wing.current?.setAttribute('opacity', num(pose.wing))
}

/** Thin overlapping sine waves across the card face: a quiet guilloche, never a security print. */
function wave(y: number, amp: number, period: number, phase: number): string {
  let d = ''
  for (let x = -74; x <= 74; x += 2) {
    const v = y + amp * Math.sin(((x + phase) / period) * Math.PI * 2)
    d += `${x === -74 ? 'M' : 'L'}${x} ${num(v)}`
  }
  return d
}
const GUILLOCHE = [wave(-12, 5, 22, 0), wave(-12, 5, 22, 7), wave(-12, 5, 22, 14)].join('')
const GUILLOCHE_ALT = [wave(8, 8, 34, 0), wave(8, 8, 34, 17)].join('')

// The Niyam mark in the photo slot: nine days spelling an N, the last one the cobalt deadline.
const MARK_DAYS: Point[] = [[0, 12], [0, 6], [0, 0], [6, 0], [6, 6], [6, 12], [12, 12], [12, 6], [12, 0]]
const MARK_DIAGONAL = new Set([3, 4, 5])

// Machine readable style strip: the product name and the record type only, no numbers.
const MRZ = ['NIYAM<<F1<OPT<<<<<<<<<<<<<<<<<<', 'WORK<RECORD<<<<<<<<<<<<<<<<<<<<<']

// Field lines: a short label bar over a value bar; the last field is the deadline.
const FIELDS = [
  { y: -31, label: 24, value: 40 },
  { y: -17, label: 30, value: 34 },
  { y: -3, label: 20, value: 44 },
]

/**
 * The paper itself, centred on the origin: a card 156 by 110 units, or a plane 144 units long
 * pointing right. `pose` only sets the first paint; later frames go through applyPose.
 */
export function PaperCraft({ refs, pose }: { refs: CraftRefs; pose: FoldPose }) {
  const clipId = `card-clip-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const day = (i: number) => {
    const [x, y] = MARK_DAYS[i] as Point
    return (
      <rect key={i} x={x} y={y} width="4" height="4" rx="0.6" className={i === 8 ? 'craft-deadline' : 'craft-day'} />
    )
  }
  return (
    <>
      <defs>
        <clipPath id={clipId}>
          <path ref={refs.clip} d={pose.body} />
        </clipPath>
      </defs>
      <path ref={refs.body} className="paper" d={pose.body} />
      <g ref={refs.decor} opacity={pose.decor} clipPath={`url(#${clipId})`}>
        <path className="craft-guilloche" d={GUILLOCHE} />
        <path className="craft-guilloche alt" d={GUILLOCHE_ALT} />
        <text className="craft-mono craft-band" x="-70" y="-44">
          NIYAM
        </text>
        <text className="craft-mono craft-band" x="70" y="-44" textAnchor="end">
          F-1 / OPT
        </text>
        <path className="craft-hair" d="M-74 -39.5H74" />
        <rect className="craft-photo" x="-70" y="-34" width="34" height="38" rx="4" />
        <g transform="translate(-61.8 -23.8) scale(1.1)">
          {MARK_DAYS.map((_, i) => (MARK_DIAGONAL.has(i) ? null : day(i)))}
          <g transform="matrix(1 0 0.25 1 -2 0)">{[3, 4, 5].map(day)}</g>
        </g>
        {FIELDS.map((f, i) => (
          <g key={f.y}>
            <rect className="craft-label" x="-28" y={f.y} width={f.label} height="2" rx="1" />
            <rect
              className={i === FIELDS.length - 1 ? 'craft-value is-deadline' : 'craft-value'}
              x="-28"
              y={f.y + 4.5}
              width={f.value}
              height="3.4"
              rx="1"
            />
          </g>
        ))}
        <text className="craft-mono craft-fine" x="-70" y="20">
          Niyam work record. Not an official document.
        </text>
        <rect className="craft-mrz" x="-74" y="26" width="148" height="25" rx="3" />
        {MRZ.map((line, i) => (
          <text
            key={line}
            className="craft-mono craft-mrz-text"
            x="-69"
            y={35.5 + i * 10}
            textLength="138"
            lengthAdjust="spacing"
          >
            {line}
          </text>
        ))}
        <g ref={refs.stamp} transform={stampTransform(pose.stamp)} opacity={Math.min(1, pose.stamp * 2)}>
          <g className="craft-stamp">
            <circle className="craft-stamp-ring" r="12" />
            <circle className="craft-stamp-ring inner" r="9" />
            <rect className="craft-deadline" x="-3" y="-3" width="6" height="6" rx="1" />
          </g>
        </g>
      </g>
      <path ref={refs.flaps} className="flap" d={pose.flaps} opacity={pose.flapOpacity} />
      <path ref={refs.creases} className="crease" d={pose.creases} opacity={pose.creaseOpacity} />
      <g ref={refs.wing} opacity={pose.wing}>
        <path className="ink" d="M78 1Q12 2.4 -50 5" />
        <rect className="wing-mark" x="-12" y="-13" width="8" height="8" rx="1.4" />
      </g>
    </>
  )
}

/* Timed scenes. */

const PRESS_MS = 160
const FOLD_START_MS = 280
const STEP_MS = 300
// Each fold moves for the first 85% of its 300 ms and holds for the rest, so the three steps read.
const STEP_MOVE = 0.85
const FOLD_END_MS = FOLD_START_MS + 3 * STEP_MS
const FLY_MS = 1100
const LAND_MS = 1300

type Curve = [Point, Point, Point, Point]
const FOLD_PATH: Curve = [[190, 180], [330, 44], [470, 300], [720, 40]]
const LAND_PATH: Curve = [[-80, 70], [150, 10], [280, 230], [415, 166]]
const FOLD_REST_T = 0.42
const CARD_SCALE = 1.15
const FOLD_PLANE_SCALE = 0.55
const LAND_PLANE_SCALE = 0.42
const TRAIL_SAMPLES = 100

const NOTE_CARD = 'Your student work record'
const NOTE_PLANE = 'Folded. Carries your deadline.'

function bezier(c: Curve, t: number, k: 0 | 1): number {
  const u = 1 - t
  return u * u * u * c[0][k] + 3 * u * u * t * c[1][k] + 3 * u * t * t * c[2][k] + t * t * t * c[3][k]
}

function tangent(c: Curve, t: number, k: 0 | 1): number {
  const u = 1 - t
  return 3 * u * u * (c[1][k] - c[0][k]) + 6 * u * t * (c[2][k] - c[1][k]) + 3 * t * t * (c[3][k] - c[2][k])
}

// Each flight path is sampled once; a frame's trail is a prefix of these points.
function sampleCurve(c: Curve): string[] {
  return Array.from({ length: TRAIL_SAMPLES + 1 }, (_, k) => {
    const t = k / TRAIL_SAMPLES
    return `${bezier(c, t, 0).toFixed(1)},${bezier(c, t, 1).toFixed(1)}`
  })
}
const FOLD_TRAIL = sampleCurve(FOLD_PATH)
const LAND_TRAIL = sampleCurve(LAND_PATH)

interface Frame {
  pose: FoldPose
  transform: string
  trail: string
  note: string
  landed: boolean
}

/** Where the plane is at `t` along a curve; `turn` 0 to 1 eases its nose into the path. */
function flightFrame(
  curve: Curve,
  t: number,
  scaleFrom: number,
  scaleTo: number,
  turn = 1,
): Pick<Frame, 'transform' | 'trail'> {
  const x = bezier(curve, t, 0)
  const y = bezier(curve, t, 1)
  const angle = (Math.atan2(tangent(curve, t, 1), tangent(curve, t, 0)) * 180) / Math.PI
  const samples = curve === FOLD_PATH ? FOLD_TRAIL : LAND_TRAIL
  const head = samples.slice(0, Math.floor(t * TRAIL_SAMPLES) + 1)
  head.push(`${x.toFixed(1)},${y.toFixed(1)}`)
  return {
    transform: `translate(${num(x)} ${num(y)}) rotate(${num(angle * turn)}) scale(${lerp(scaleFrom, scaleTo, t).toFixed(3)})`,
    trail: t > 0 ? head.join(' ') : '',
  }
}

const foldFlight = (t: number, turn = 1) => flightFrame(FOLD_PATH, t, CARD_SCALE, FOLD_PLANE_SCALE, turn)
const landFlight = (t: number) => flightFrame(LAND_PATH, t, LAND_PLANE_SCALE, LAND_PLANE_SCALE)

function restFrame(variant: 'fold' | 'land'): Frame {
  return {
    pose: PLANE_POSE,
    ...(variant === 'fold' ? foldFlight(FOLD_REST_T) : landFlight(1)),
    note: NOTE_PLANE,
    landed: variant === 'land',
  }
}

const CARD_AT_REST = `translate(${FOLD_PATH[0][0]} ${FOLD_PATH[0][1]}) scale(${CARD_SCALE})`

function startFrame(variant: 'fold' | 'land'): Frame {
  if (variant === 'land') return { ...restFrame('land'), ...landFlight(0), landed: false }
  return { pose: { ...SHEET_POSE, stamp: 0 }, transform: CARD_AT_REST, trail: '', note: NOTE_CARD, landed: false }
}

function foldFrame(elapsed: number): Frame | null {
  if (elapsed < FOLD_START_MS) {
    // The deadline stamp presses onto the card, then the card holds a beat before folding.
    const pose = { ...SHEET_POSE, stamp: easeOut(clamp01(elapsed / PRESS_MS)) }
    return { pose, transform: CARD_AT_REST, trail: '', note: NOTE_CARD, landed: false }
  }
  if (elapsed < FOLD_END_MS) {
    const into = elapsed - FOLD_START_MS
    const i = Math.min(2, Math.floor(into / STEP_MS))
    const local = Math.min(1, (into - i * STEP_MS) / (STEP_MS * STEP_MOVE))
    return { pose: foldPose(i, local), transform: CARD_AT_REST, trail: '', note: NOTE_CARD, landed: false }
  }
  const f = (elapsed - FOLD_END_MS) / FLY_MS
  if (f >= 1) return null
  // The new plane eases off the spot and glides to its resting place on the trail, so the scene
  // ends where the resting frame is drawn and never jumps.
  return { ...restFrame('fold'), ...foldFlight(FOLD_REST_T * ease(f), smoothstep(clamp01(f / 0.3))) }
}

function landFrame(elapsed: number): Frame | null {
  const f = elapsed / LAND_MS
  if (f >= 1) return null
  return { ...restFrame('land'), ...landFlight(easeOut(f)), landed: false }
}

export function PlaneScene({ variant }: { variant: 'fold' | 'land' }) {
  const reduce = useReducedMotion()
  const rootRef = useRef<HTMLDivElement>(null)
  const craftRef = useRef<SVGGElement>(null)
  const trailRef = useRef<SVGPolylineElement>(null)
  const refs = useCraftRefs()
  // Before it plays, the scene shows its first frame (the card), so entering the screen starts the
  // story from the top; under reduced motion it shows the resting frame and never moves.
  const [initial] = useState(() => (reduce ? restFrame(variant) : startFrame(variant)))
  const [note, setNote] = useState(initial.note)
  const [landed, setLanded] = useState(initial.landed)
  const [visible, setVisible] = useState(false)
  const visibleRef = useRef(false)
  const playedRef = useRef(false)
  // Clock for the running animation: elapsed time only advances while the scene is on screen.
  const clock = useRef({ raf: null as number | null, playing: false, elapsed: 0, last: null as number | null })

  const apply = useCallback(
    (frame: Frame) => {
      applyPose(refs, frame.pose)
      craftRef.current?.setAttribute('transform', frame.transform)
      trailRef.current?.setAttribute('points', frame.trail)
      setNote(frame.note)
      setLanded(frame.landed)
    },
    // The ref objects inside `refs` are stable for the life of the component, so the first
    // render's bundle is the one every frame writes through.
    [],
  )

  const tick = useCallback(
    (now: number) => {
      const c = clock.current
      c.raf = null
      // Cap a single step so a long pause (hidden tab) does not skip the scene ahead.
      c.elapsed += c.last === null ? 0 : Math.min(64, Math.max(0, now - c.last))
      c.last = now
      const next = variant === 'fold' ? foldFrame(c.elapsed) : landFrame(c.elapsed)
      if (next === null) {
        c.playing = false
        c.last = null
        apply(restFrame(variant))
        return
      }
      apply(next)
      if (visibleRef.current) c.raf = requestAnimationFrame(tick)
      else c.last = null
    },
    [apply, variant],
  )

  const play = useCallback(() => {
    const c = clock.current
    if (c.raf !== null) cancelAnimationFrame(c.raf)
    c.raf = null
    if (reduce) {
      c.playing = false
      apply(restFrame(variant))
      return
    }
    c.playing = true
    c.elapsed = 0
    c.last = null
    apply(startFrame(variant))
    c.raf = requestAnimationFrame(tick)
  }, [apply, reduce, tick, variant])

  useEffect(() => {
    const node = rootRef.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? false), {
      threshold: 0.35,
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    visibleRef.current = visible
    const c = clock.current
    if (visible && !playedRef.current) {
      playedRef.current = true
      play()
      return
    }
    // Resume a scene that was paused when it left the screen.
    if (visible && c.playing && c.raf === null) c.raf = requestAnimationFrame(tick)
  }, [visible, play, tick])

  // Reduced motion switched on mid scene: stop and show the resting frame.
  useEffect(() => {
    if (!reduce) return
    const c = clock.current
    if (c.raf !== null) cancelAnimationFrame(c.raf)
    c.raf = null
    c.playing = false
    apply(restFrame(variant))
  }, [reduce, apply, variant])

  useEffect(
    () => () => {
      const c = clock.current
      if (c.raf !== null) cancelAnimationFrame(c.raf)
      c.raf = null
    },
    [],
  )

  const title =
    variant === 'fold'
      ? 'A Niyam student work record card with a cobalt deadline stamp folds into a paper plane and glides off along a dotted trail'
      : 'A paper plane glides in and lands on the deadline square'

  return (
    <div ref={rootRef} className={`plane-scene plane-${variant}`}>
      <svg viewBox={variant === 'fold' ? '70 20 470 300' : '0 0 560 260'} role="img" aria-label={title}>
        {variant === 'land' && (
          <g className="land-target" aria-hidden="true">
            {[0, 1, 2].flatMap((row) =>
              [0, 1, 2].map((col) => {
                const deadline = row === 1 && col === 2
                return (
                  <rect
                    key={`${row}-${col}`}
                    x={402 + col * 22}
                    y={124 + row * 22}
                    width="16"
                    height="16"
                    rx="3"
                    className={deadline ? `day-deadline${landed ? ' landed' : ''}` : 'day'}
                  />
                )
              }),
            )}
          </g>
        )}
        <polyline ref={trailRef} className="trail" points={initial.trail} />
        <g ref={craftRef} transform={initial.transform}>
          <PaperCraft refs={refs} pose={initial.pose} />
        </g>
      </svg>
      {variant === 'fold' && (
        <p className="plane-note mono" aria-hidden="true">
          {note}
        </p>
      )}
    </div>
  )
}
