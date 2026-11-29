/**
 * Clouds: three light, flat clouds near the top of a tinted beat panel, the travel backdrop for
 * the story. Each is two fills (a sky-2 underside and a white top), no blur. They drift a few
 * pixels on a slow loop that only runs while the panel is on screen; under reduced motion they
 * rest in place. Purely decorative and hidden from assistive technology.
 * Story beat: backdrop for beats 2 (Tension) and 4 (How it works).
 * Props: none. No data.
 */
import { useInView } from 'motion/react'
import { useRef } from 'react'

function Cloud({ className }: { className: string }) {
  return (
    <svg className={`cloud ${className}`} viewBox="0 0 120 52" focusable="false">
      <g fill="var(--sky-2)" transform="translate(0 3)">
        <circle cx="38" cy="30" r="16" />
        <circle cx="62" cy="22" r="20" />
        <circle cx="88" cy="31" r="14" />
        <rect x="18" y="30" width="86" height="16" rx="8" />
      </g>
      <g fill="var(--paper)">
        <circle cx="38" cy="30" r="16" />
        <circle cx="62" cy="22" r="20" />
        <circle cx="88" cy="31" r="14" />
        <rect x="18" y="30" width="86" height="16" rx="8" />
      </g>
    </svg>
  )
}

export function Clouds() {
  const ref = useRef<HTMLDivElement>(null)
  const live = useInView(ref)
  return (
    <div ref={ref} className={`clouds${live ? ' is-live' : ''}`} aria-hidden="true">
      <Cloud className="cloud-a" />
      <Cloud className="cloud-b" />
      <Cloud className="cloud-c" />
    </div>
  )
}
