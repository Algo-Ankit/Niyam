/**
 * Inertial wheel scrolling with Lenis, so scroll-linked scenes (the paper plane, the pinned How it
 * works beat) move smoothly instead of in wheel-sized jumps. Touch keeps native scrolling, and
 * nothing is installed when the reader prefers reduced motion.
 */
import Lenis from 'lenis'
import { useReducedMotion } from 'motion/react'
import { useEffect } from 'react'

export function useSmoothScroll(): void {
  const reduce = useReducedMotion()
  useEffect(() => {
    if (reduce) return
    // anchors: in-page links (#how, #faq) glide too, stopping clear of the floating nav.
    const lenis = new Lenis({ autoRaf: true, lerp: 0.11, smoothWheel: true, anchors: { offset: -96 } })
    return () => lenis.destroy()
  }, [reduce])
}
