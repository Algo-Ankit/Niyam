/**
 * PlaneScene: the hand drawn paper plane. Story beats 1 (Hook) and 8 (Close), and the 404 view.
 *
 * - variant "fold": a sheet of dates folds into a plane in three steps that mirror the pipeline
 *   (read, computed by code, cited and checked), then glides off along a dotted trail and rests.
 * - variant "land": the plane glides in and lands on the deadline square of the Niyam mark.
 *
 * Plays once when it first scrolls into view; the replay button runs it again. The animation
 * writes SVG attributes straight to a handful of small elements from requestAnimationFrame, runs
 * only while playing, pauses while the scene is off screen and stops when the scene is done.
 * Under reduced motion it renders the resting frame only.
 *
 * Props: { variant: 'fold' | 'land' }. Also exports the paper geometry and pose helpers that
 * ScrollPlane draws with (Point, SHAPES, ease, blend, asPoints, handPath, foldPose, PaperCraft,
 * applyPose). No data contract: purely illustrative.
 */
import { useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'

export type Point = [number, number]

// Every shape has six points so each fold is a straight point by point blend.
export const SHAPES: Point[][] = [
  [[-60, -80], [0, -80], [60, -80], [60, 80], [0, 80], [-60, 80]],
  [[-60, -20], [0, -80], [60, -20], [60, 80], [0, 80], [-60, 80]],
  [[-26, -4], [0, -80], [26, -4], [18, 80], [0, 80], [-18, 80]],
  [[80, 0], [-62, -30], [-46, -2], [-64, 8], [-54, 18], [78, 2]],
]

// The left flap of the first two folds: the top corner turns over the crease and lands on the
// sheet, then rides along as the sheet narrows. The right flap is its mirror image.
const FLAP_KEYS: Point[][] = [
  [[0, -80], [-60, -20], [-60, -80]],
  [[0, -80], [-60, -20], [0, -20]],
  [[0, -80], [-26, -4], [0, -4]],
]

// A fixed, slightly uneven bow per edge: the outline reads as drawn by hand but never moves.
const WOBBLE = [1, -0.7, 0.85, -1, 0.55, -0.8]

const FOLD_NOTES = ['Your dates', 'Computed by code', 'Cited to 8 CFR 214.2(f)', 'Checked. Ready.']

const FOLD_MS = 650
const PAUSE_MS = 380
const FLY_MS = 1900

type Curve = [Point, Point, Point, Point]
const FOLD_PATH: Curve = [[190, 180], [330, 44], [470, 300], [720, 40]]
const LAND_PATH: Curve = [[-80, 70], [150, 10], [280, 230], [415, 166]]
const FOLD_REST_T = 0.42
const TRAIL_SAMPLES = 100

export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
const smoothstep = (t: number) => t * t * (3 - 2 * t)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const num = (n: number) => String(Math.round(n * 100) / 100)

function bezier(c: Curve, t: number, k: 0 | 1): number {
  const u = 1 - t
  return u * u * u * c[0][k] + 3 * u * u * t * c[1][k] + 3 * u * t * t * c[2][k] + t * t * t * c[3][k]
}

function tangent(c: Curve, t: number, k: 0 | 1): number {
  const u = 1 - t
  return 3 * u * u * (c[1][k] - c[0][k]) + 6 * u * t * (c[2][k] - c[1][k]) + 3 * t * t * (c[3][k] - c[2][k])
}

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

/** A closed outline whose edges bow a hair off straight, the way a pen line drifts. */
export function handPath(points: Point[]): string {
  let d = ''
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length] as Point
    if (i === 0) d += `M${num(p[0])} ${num(p[1])}`
    const dx = q[0] - p[0]
    const dy = q[1] - p[1]
    const len = Math.hypot(dx, dy)
    if (len < 0.01) {
      d += `L${num(q[0])} ${num(q[1])}`
      return
    }
    const bow = Math.min(1.6, len * 0.014) * (WOBBLE[i % WOBBLE.length] as number)
    const cx = (p[0] + q[0]) / 2 - (dy / len) * bow
    const cy = (p[1] + q[1]) / 2 + (dx / len) * bow
    d += `Q${num(cx)} ${num(cy)} ${num(q[0])} ${num(q[1])}`
  })
  return `${d}Z`
}

const mirror = (shape: Point[]): Point[] => shape.map(([x, y]) => [-x, y])

/** Everything about the paper that changes while it folds. */
export interface FoldPose {
  body: string
  flaps: string
  flapOpacity: number
  decor: number
  creases: number
  wing: number
}

/**
 * The paper part way through fold `step` (0, 1 or 2), `local` 0 to 1 within that step. Step 0
 * turns the top corners down, step 1 narrows the sheet, step 2 opens it into a plane.
 */
export function foldPose(step: number, local: number): FoldPose {
  const i = Math.min(2, Math.max(0, Math.floor(step)))
  const t = clamp01(local)
  const e = ease(t)
  const flap =
    i === 2 ? (FLAP_KEYS[2] as Point[]) : blendPoints(FLAP_KEYS[i] as Point[], FLAP_KEYS[i + 1] as Point[], e)
  return {
    body: handPath(blendPoints(SHAPES[i] as Point[], SHAPES[i + 1] as Point[], e)),
    flaps: handPath(flap) + handPath(mirror(flap)),
    flapOpacity: i === 0 ? Math.min(1, t * 4) : i === 1 ? 1 : Math.max(0, 1 - t * 2.5),
    decor: i === 0 ? 1 - e : 0,
    creases: i === 0 ? e : i === 1 ? 1 : 1 - e,
    wing: i === 2 ? e : 0,
  }
}

export const SHEET_POSE = foldPose(0, 0)
export const PLANE_POSE = foldPose(2, 1)

export interface CraftRefs {
  body: RefObject<SVGPathElement | null>
  flaps: RefObject<SVGPathElement | null>
  decor: RefObject<SVGGElement | null>
  creases: RefObject<SVGGElement | null>
  wing: RefObject<SVGPathElement | null>
}

export function useCraftRefs(): CraftRefs {
  return {
    body: useRef<SVGPathElement>(null),
    flaps: useRef<SVGPathElement>(null),
    decor: useRef<SVGGElement>(null),
    creases: useRef<SVGGElement>(null),
    wing: useRef<SVGPathElement>(null),
  }
}

/** Writes a pose straight to the drawing: no React render per animation frame. */
export function applyPose(refs: CraftRefs, pose: FoldPose): void {
  refs.body.current?.setAttribute('d', pose.body)
  refs.flaps.current?.setAttribute('d', pose.flaps)
  refs.flaps.current?.setAttribute('opacity', num(pose.flapOpacity))
  refs.decor.current?.setAttribute('opacity', num(pose.decor))
  refs.creases.current?.setAttribute('opacity', num(pose.creases))
  refs.wing.current?.setAttribute('opacity', num(pose.wing))
}

/**
 * The paper itself, centred on the origin: a sheet 120 by 160 units, or a plane 144 units long
 * pointing right. `pose` only sets the first paint; later frames go through applyPose.
 */
export function PaperCraft({ refs, pose }: { refs: CraftRefs; pose: FoldPose }) {
  return (
    <>
      <path ref={refs.body} className="paper" d={pose.body} />
      <g ref={refs.decor} opacity={pose.decor}>
        <path className="ink thin" d="M-42 -58q30 -1.1 60 0.3M-42 -44q42 1 84 -0.4M-42 -30q35 -0.9 70 0.5" />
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
      <path ref={refs.flaps} className="flap" d={pose.flaps} opacity={pose.flapOpacity} />
      <g ref={refs.creases} opacity={pose.creases}>
        <path className="crease" d="M0 -80C0.8 -28 -0.6 28 0 80" />
        <path className="crease" d="M-60 -20Q-29 -51.5 0 -80Q29.5 -49 60 -20" />
      </g>
      <path ref={refs.wing} className="ink" d="M78 0Q12 1.4 -52 4" opacity={pose.wing} />
    </>
  )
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
function flightFrame(curve: Curve, t: number, scaleTo: number, turn = 1): Pick<Frame, 'transform' | 'trail'> {
  const x = bezier(curve, t, 0)
  const y = bezier(curve, t, 1)
  const angle = (Math.atan2(tangent(curve, t, 1), tangent(curve, t, 0)) * 180) / Math.PI
  const samples = curve === FOLD_PATH ? FOLD_TRAIL : LAND_TRAIL
  const head = samples.slice(0, Math.floor(t * TRAIL_SAMPLES) + 1)
  head.push(`${x.toFixed(1)},${y.toFixed(1)}`)
  return {
    transform: `translate(${num(x)} ${num(y)}) rotate(${num(angle * turn)}) scale(${lerp(1, scaleTo, t).toFixed(3)})`,
    trail: t > 0 ? head.join(' ') : '',
  }
}

function restFrame(variant: 'fold' | 'land'): Frame {
  const curve = variant === 'fold' ? FOLD_PATH : LAND_PATH
  const t = variant === 'fold' ? FOLD_REST_T : 1
  return {
    pose: PLANE_POSE,
    ...flightFrame(curve, t, variant === 'fold' ? 0.55 : 0.42),
    note: FOLD_NOTES[3] as string,
    landed: variant === 'land',
  }
}

function startFrame(variant: 'fold' | 'land'): Frame {
  if (variant === 'land') return { ...restFrame('land'), ...flightFrame(LAND_PATH, 0, 0.42), landed: false }
  const [x, y] = FOLD_PATH[0]
  return {
    pose: SHEET_POSE,
    transform: `translate(${x} ${y})`,
    trail: '',
    note: FOLD_NOTES[0] as string,
    landed: false,
  }
}

function foldFrame(elapsed: number): Frame | null {
  const step = FOLD_MS + PAUSE_MS
  if (elapsed < 3 * step) {
    const i = Math.floor(elapsed / step)
    const local = Math.min(1, (elapsed - i * step) / FOLD_MS)
    const [x, y] = FOLD_PATH[0]
    return {
      pose: foldPose(i, local),
      transform: `translate(${x} ${y})`,
      trail: '',
      note: FOLD_NOTES[local > 0.5 ? i + 1 : i] as string,
      landed: false,
    }
  }
  const f = (elapsed - 3 * step) / FLY_MS
  if (f >= 1) return null
  // The new plane eases off the spot and glides to its resting place on the trail, so the scene
  // ends where the resting frame is drawn and never jumps.
  return { ...restFrame('fold'), ...flightFrame(FOLD_PATH, FOLD_REST_T * ease(f), 0.55, smoothstep(clamp01(f / 0.3))) }
}

function landFrame(elapsed: number): Frame | null {
  const f = elapsed / (FLY_MS * 1.1)
  if (f >= 1) return null
  return { ...restFrame('land'), ...flightFrame(LAND_PATH, easeOut(f), 0.42), landed: false }
}

export function PlaneScene({ variant }: { variant: 'fold' | 'land' }) {
  const reduce = useReducedMotion()
  const rootRef = useRef<HTMLDivElement>(null)
  const craftRef = useRef<SVGGElement>(null)
  const trailRef = useRef<SVGPolylineElement>(null)
  const refs = useCraftRefs()
  const [initial] = useState(() => restFrame(variant))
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
      ? 'A hand drawn sheet of dates folds into a paper plane in three steps and glides off along a dotted trail'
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
        {variant === 'fold' && (
          <text className="plane-note" x="96" y="304">
            {note}
          </text>
        )}
      </svg>
      <button type="button" className="plane-replay chip" onClick={play}>
        {variant === 'fold' ? 'Fold it again' : 'Fly it again'}
      </button>
    </div>
  )
}
