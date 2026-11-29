/**
 * Guilloche: the faint security style background of the Niyam work record, drawn as thin
 * overlapping sine waves in a repeating SVG pattern. Vector, never blurred, never animated, and
 * plainly decorative: it imitates no real document's security printing.
 * Story beat: 1 (Hook) on the hero card, and the scan strip under follow-ups. No props.
 */
import { useId } from 'react'

export function Guilloche() {
  const id = useId().replace(/:/g, '')
  return (
    <svg className="pp-guilloche" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={`pp-g-${id}`} width="120" height="22" patternUnits="userSpaceOnUse">
          <path className="g1" d="M0 11 Q15 3 30 11 T60 11 T90 11 T120 11" />
          <path className="g1" d="M0 11 Q15 19 30 11 T60 11 T90 11 T120 11" />
          <path className="g2" d="M-15 11 Q7.5 0 30 11 T75 11 T120 11 T165 11" />
          <path className="g2" d="M-15 11 Q7.5 22 30 11 T75 11 T120 11 T165 11" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#pp-g-${id})`} />
    </svg>
  )
}
