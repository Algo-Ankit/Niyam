/**
 * Inertial wheel scrolling with Lenis, so scroll-linked scenes (the paper plane, the pinned How it
 * works beat) move smoothly instead of in wheel-sized jumps. Touch keeps native scrolling, and
 * nothing is installed when the reader prefers reduced motion.
 *
 * The running instance is shared through this module so that scroll-linked code can draw in the
 * same frame Lenis moves the page (onSmoothScroll), and so programmatic scrolls go through Lenis
 * instead of fighting it (scrollToElement).
 */
import Lenis from 'lenis'
import { useReducedMotion } from 'motion/react'
import { useEffect } from 'react'

export interface SmoothScrollTick {
  /** True while Lenis is animating the page; the callback then runs inside its frame. */
  smoothing: boolean
  /** The animation frame timestamp Lenis is drawing, in ms. */
  time: number
}

type Listener = (tick: SmoothScrollTick) => void

let active: Lenis | null = null
const listeners = new Set<Listener>()

// In and out so long anchor jumps start and arrive gently instead of snapping off the mark.
const glide = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const JUMP = { duration: 1.15, easing: glide }

/** Subscribe to every scroll Lenis drives. Returns the unsubscribe function. */
export function onSmoothScroll(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** True while Lenis is animating the page toward a wheel or programmatic target. */
export function isSmoothScrolling(): boolean {
  return active?.isScrolling === 'smooth'
}

/**
 * Scroll an element into view. With Lenis running this goes through Lenis, which honours the
 * element's scroll-margin-top like the browser does; otherwise it falls back to scrollIntoView.
 */
export function scrollToElement(element: HTMLElement, block: 'start' | 'center' = 'start'): void {
  if (active) {
    const offset =
      block === 'center' ? -Math.max(0, (window.innerHeight - element.getBoundingClientRect().height) / 2) : 0
    active.scrollTo(element, { ...JUMP, offset })
    return
  }
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  element.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block })
}

export function useSmoothScroll(): void {
  const reduce = useReducedMotion()
  useEffect(() => {
    if (reduce) return
    const lenis = new Lenis({
      autoRaf: true,
      // A little more glide than the default 0.1, still quick to answer a new wheel turn.
      lerp: 0.09,
      smoothWheel: true,
      // Wheel over a scrollable box (the question textarea, a wide table) scrolls that box.
      allowNestedScroll: true,
      stopInertiaOnNavigate: true,
      // In-page links (#how, #faq, #top) glide too. The gap under the floating nav comes from each
      // target's scroll-margin-top, which Lenis honours, so no extra offset is added here.
      anchors: JUMP,
    })
    active = lenis
    const off = lenis.on('scroll', (instance: Lenis) => {
      const tick = { smoothing: instance.isScrolling === 'smooth', time: instance.time }
      for (const listener of listeners) listener(tick)
    })
    return () => {
      off()
      if (active === lenis) active = null
      lenis.destroy()
    }
  }, [reduce])
}
