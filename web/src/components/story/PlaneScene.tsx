/**
 * PlaneScene: the hand drawn paper plane. Story beats 1 (Hook) and 8 (Close).
 *
 * - variant "fold": a sheet of dates folds into a plane in three steps that mirror the pipeline
 *   (read, computed by code, cited and checked), then flies along the timeline and parks.
 * - variant "land": the plane glides in and lands on the deadline square of the Niyam mark.
 *
 * Plays once when it first scrolls into view; the replay button runs it again. Under reduced
 * motion it renders the resting frame only. No data contract: purely illustrative.
 */
import { useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'

export type Point = [number, number]

// Every shape has six points so each fold is a straight point by point blend.
export const SHAPES: Point[][] = [
  [[-60, -80], [0, -80], [60, -80], [60, 80], [0, 80], [-60, 80]],
  [[-60, -20], [0, -80], [60, -20], [60, 80], [0, 80], [-60, 80]],
  [[-26, -4], [0, -80], [26, -4], [18, 80], [0, 80], [-18, 80]],
  [[80, 0], [-62, -30], [-46, -2], [-64, 8], [-54, 18], [78, 2]],
]
const PLANE = SHAPES[3] as Point[]
const FOLD_NOTES = ['Your dates', 'Computed by code', 'Cited to 8 CFR 214.2(f)', 'Checked. Ready.']

const FOLD_MS = 650
const PAUSE_MS = 380
const FLY_MS = 1900

type Curve = [Point, Point, Point, Point]
const FOLD_PATH: Curve = [[190, 180], [330, 44], [470, 300], [720, 40]]
const LAND_PATH: Curve = [[-80, 70], [150, 10], [280, 230], [415, 166]]
const FOLD_REST_T = 0.42

export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

function bezier(c: Curve, t: number, k: 0 | 1): number {
  const u = 1 - t
  return u * u * u * c[0][k] + 3 * u * u * t * c[1][k] + 3 * u * t * t * c[2][k] + t * t * t * c[3][k]
}

function tangent(c: Curve, t: number, k: 0 | 1): number {
  const u = 1 - t
  return 3 * u * u * (c[1][k] - c[0][k]) + 6 * u * t * (c[2][k] - c[1][k]) + 3 * t * t * (c[3][k] - c[2][k])
}

export function blend(from: Point[], to: Point[], t: number): string {
  return from.map((p, i) => {
    const q = to[i] as Point
    return `${lerp(p[0], q[0], t).toFixed(1)},${lerp(p[1], q[1], t).toFixed(1)}`
  }).join(' ')
}

export const asPoints = (shape: Point[]) => shape.map((p) => p.join(',')).join(' ')

interface Frame {
  body: string
  transform: string
  decor: number
  creases: number
  wing: number
  trail: string
  note: string
  landed: boolean
}

function flightFrame(curve: Curve, t: number, scaleTo: number): Pick<Frame, 'transform' | 'trail'> {
  const x = bezier(curve, t, 0)
  const y = bezier(curve, t, 1)
  const angle = (Math.atan2(tangent(curve, t, 1), tangent(curve, t, 0)) * 180) / Math.PI
  const points: string[] = []
  for (let s = 0; s <= t + 1e-6; s += 0.02) {
    points.push(`${bezier(curve, s, 0).toFixed(1)},${bezier(curve, s, 1).toFixed(1)}`)
  }
  return {
    transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${lerp(1, scaleTo, t).toFixed(3)})`,
    trail: points.join(' '),
  }
}

function restFrame(variant: 'fold' | 'land'): Frame {
  const curve = variant === 'fold' ? FOLD_PATH : LAND_PATH
  const t = variant === 'fold' ? FOLD_REST_T : 1
  return {
    body: asPoints(PLANE),
    ...flightFrame(curve, t, variant === 'fold' ? 0.55 : 0.42),
    decor: 0,
    creases: 0,
    wing: 1,
    note: FOLD_NOTES[3] as string,
    landed: variant === 'land',
  }
}

function startFrame(variant: 'fold' | 'land'): Frame {
  if (variant === 'land') return { ...restFrame('land'), ...flightFrame(LAND_PATH, 0, 0.42), trail: '', landed: false }
  const [x, y] = FOLD_PATH[0]
  return {
    body: asPoints(SHAPES[0] as Point[]),
    transform: `translate(${x} ${y})`,
    decor: 1,
    creases: 0,
    wing: 0,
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
      body: blend(SHAPES[i] as Point[], SHAPES[i + 1] as Point[], ease(local)),
      transform: `translate(${x} ${y})`,
      decor: i === 0 ? 1 - local : 0,
      creases: i === 0 ? local : i === 1 ? 1 : 1 - local,
      wing: i === 2 ? local : 0,
      trail: '',
      note: FOLD_NOTES[local > 0.5 ? i + 1 : i] as string,
      landed: false,
    }
  }
  const f = (elapsed - 3 * step) / FLY_MS
  if (f >= 1) return null
  return { ...restFrame('fold'), ...flightFrame(FOLD_PATH, f * f, 0.55) }
}

function landFrame(elapsed: number): Frame | null {
  const f = elapsed / (FLY_MS * 1.1)
  if (f >= 1) return null
  const t = 1 - Math.pow(1 - f, 2)
  return { ...restFrame('land'), ...flightFrame(LAND_PATH, t, 0.42), landed: false }
}

export function PlaneScene({ variant }: { variant: 'fold' | 'land' }) {
  const reduce = useReducedMotion()
  const filterId = `rough-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const rootRef = useRef<HTMLDivElement>(null)
  const noiseRef = useRef<SVGFETurbulenceElement>(null)
  const rafRef = useRef<number | null>(null)
  const parkTimer = useRef<number | null>(null)
  const [frame, setFrame] = useState<Frame>(() => restFrame(variant))
  const [visible, setVisible] = useState(false)
  const playedRef = useRef(false)

  const play = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    if (parkTimer.current !== null) window.clearTimeout(parkTimer.current)
    if (reduce) {
      setFrame(restFrame(variant))
      return
    }
    setFrame(startFrame(variant))
    const t0 = performance.now()
    const tick = (now: number) => {
      // The frame timestamp can be slightly earlier than t0, so clamp to keep the fold index valid.
      const elapsed = Math.max(0, now - t0)
      const next = variant === 'fold' ? foldFrame(elapsed) : landFrame(elapsed)
      if (next === null) {
        rafRef.current = null
        // The fold flight leaves the frame; park it back on the path so the scene never ends empty.
        parkTimer.current = window.setTimeout(() => setFrame(restFrame(variant)), variant === 'fold' ? 700 : 0)
        return
      }
      setFrame(next)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [reduce, variant])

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
    if (visible && !playedRef.current) {
      playedRef.current = true
      play()
    }
  }, [visible, play])

  // Swapping the noise seed every 110ms makes the ink "boil" like hand drawn animation.
  // It only runs while the scene is on screen, so it costs nothing elsewhere on the page.
  useEffect(() => {
    if (reduce || !visible) return
    let seed = 1
    const timer = window.setInterval(() => {
      seed = (seed % 4) + 1
      noiseRef.current?.setAttribute('seed', String(seed))
    }, 110)
    return () => window.clearInterval(timer)
  }, [reduce, visible])

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      if (parkTimer.current !== null) window.clearTimeout(parkTimer.current)
    },
    [],
  )

  const title =
    variant === 'fold'
      ? 'A hand drawn sheet of dates folds into a paper plane in three steps and flies away'
      : 'A paper plane glides in and lands on the deadline square'

  return (
    <div ref={rootRef} className={`plane-scene plane-${variant}`}>
      <svg viewBox={variant === 'fold' ? '70 20 470 300' : '0 0 560 260'} role="img" aria-label={title}>
        <defs>
          <filter id={filterId} x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence ref={noiseRef} type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={1} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={3.5} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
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
                    rx="2"
                    className={deadline ? `day-deadline${frame.landed ? ' landed' : ''}` : 'day'}
                  />
                )
              }),
            )}
          </g>
        )}
        <g filter={`url(#${filterId})`}>
          <polyline className="trail" points={frame.trail} />
          <g transform={frame.transform}>
            <polygon className="paper" points={frame.body} />
            <g opacity={frame.decor}>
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
            <g opacity={frame.creases}>
              <path className="crease" d="M0 -80V80" />
              <path className="crease" d="M-60 -20L0 -80L60 -20" />
            </g>
            <path className="ink" d="M78 0L-52 4" opacity={frame.wing} />
          </g>
        </g>
        {variant === 'fold' && (
          <text className="plane-note" x="96" y="304">
            {frame.note}
          </text>
        )}
      </svg>
      <button type="button" className="plane-replay chip" onClick={play}>
        {variant === 'fold' ? 'Fold it again' : 'Fly it again'}
      </button>
    </div>
  )
}
