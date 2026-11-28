/**
 * Smoothed wheel scrolling with Lenis, so scroll-linked scenes (the paper plane, the pinned How it
 * works beat) move smoothly instead of in wheel-sized jumps. Tuned to feel direct: the page closes
 * most of the gap to each wheel turn within a few frames, with only a short settle. Touch keeps
 * native scrolling, and nothing is installed when the reader prefers reduced motion.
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

// Anchor jumps leave at once and settle gently on the mark (ease out), and stay short.
const glide = (t: number) => 1 - Math.pow(1 - t, 4)
const JUMP = { duration: 0.8, easing: glide }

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
      // Less trailing than the default 0.1: each frame covers 16% of the remaining distance.
      lerp: 0.16,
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
