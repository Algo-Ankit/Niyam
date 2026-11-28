/**
 * useOffscreenPause: writes data-paused="true" on the referenced element while it is off screen,
 * so CSS loops inside it (scan light, active stamp ring, clouds) pause with one attribute and
 * resume in step. Story beat: none. Data contract: a ref in, nothing out.
 */
import { useEffect, type RefObject } from 'react'

export function useOffscreenPause(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => {
      node.dataset.paused = entry?.isIntersecting ? 'false' : 'true'
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref])
}
