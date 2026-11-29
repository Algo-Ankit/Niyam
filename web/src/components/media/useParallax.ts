/**
 * useParallax: drifts the referenced element vertically at a fraction of the scroll speed, so a
 * background photo moves a little slower than the page. It writes only `transform` (one
 * translate3d per animation frame), measures the element's parent, which never moves, and stops
 * listening while the element is off screen. Off on narrow screens and under reduced motion, where
 * the element rests untransformed. Where it appears: the hero sky (Hero.tsx).
 * Data contract: a ref in; `factor` is the share of the scroll distance to offset (0.18 means the
 * photo moves 18 percent slower), `max` caps the offset in pixels so the photo never runs out of
 * its overscan. Nothing out.
 */
import { useEffect, type RefObject } from 'react'

const WIDE_AND_MOVING = '(min-width: 1024px) and (prefers-reduced-motion: no-preference)'

export function useParallax(
  ref: RefObject<HTMLElement | null>,
  { factor = 0.18, max = 140 }: { factor?: number; max?: number } = {},
): void {
  useEffect(() => {
    const node = ref.current
    const anchor = node?.parentElement
    if (!node || !anchor || typeof window.matchMedia !== 'function') return
    const query = window.matchMedia(WIDE_AND_MOVING)
    let frame = 0
    let visible = true
    let running = false

    const apply = () => {
      frame = 0
      const scrolled = Math.max(0, -anchor.getBoundingClientRect().top)
      const offset = Math.min(max, scrolled * factor)
      node.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`
    }
    const onScroll = () => {
      if (visible && frame === 0) frame = requestAnimationFrame(apply)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false
      if (visible) onScroll()
    })

    const start = () => {
      if (running) return
      running = true
      observer.observe(anchor)
      window.addEventListener('scroll', onScroll, { passive: true })
      apply()
    }
    const stop = () => {
      if (!running) return
      running = false
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
      frame = 0
      node.style.transform = ''
    }
    const sync = () => (query.matches ? start() : stop())

    sync()
    query.addEventListener('change', sync)
    return () => {
      query.removeEventListener('change', sync)
      stop()
    }
  }, [ref, factor, max])
}
