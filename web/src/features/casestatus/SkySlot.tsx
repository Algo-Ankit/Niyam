/**
 * SkySlot: the "photo" window of the Case status visa page, a small sky scene (gradient, two
 * clouds, a plane on a dotted route) with its children, usually the Niyam Mark, framed on top.
 * Appears inside CaseStatusCard only. Decorative and aria-hidden; the clouds drift by a few
 * pixels with transform only and rest still under prefers-reduced-motion.
 * Props: `children`, the emblem drawn in the white frame.
 */
import { useId, type ReactNode } from 'react'

export function SkySlot({ children }: { children: ReactNode }) {
  const id = useId().replace(/:/g, '')
  return (
    <div className="cs-photo" aria-hidden="true">
      <svg className="cs-sky" viewBox="0 0 96 120" preserveAspectRatio="xMidYMid slice" focusable="false">
        <defs>
          <linearGradient id={`cs-sky-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d9e6ff" />
            <stop offset="0.6" stopColor="#eef3ff" />
            <stop offset="1" stopColor="#ffffff" />
          </linearGradient>
        </defs>
        <rect width="96" height="120" fill={`url(#cs-sky-${id})`} />
        <path className="cs-route" d="M-4 96 C 24 86, 46 60, 100 30" />
        <g className="cs-cloud cs-cloud-a">
          <path d="M10 34h30a7 7 0 0 0-6-11 9 9 0 0 0-17 1 6 6 0 0 0-7 10z" />
        </g>
        <g className="cs-cloud cs-cloud-b">
          <path d="M52 92h34a8 8 0 0 0-7-12 10 10 0 0 0-19 1 7 7 0 0 0-8 11z" />
        </g>
        <path
          className="cs-plane"
          transform="translate(70 36) rotate(-28) scale(0.9)"
          d="M-8 0l16-1.2 4 1.2-4 1.2L-8 0zM-1 -0.5L-4 -7h2.4L4 -0.8zM-1 0.5L-4 7h2.4L4 0.8zM-7 -0.3L-9 -3.5h1.6L-4.5 -0.4zM-7 0.3L-9 3.5h1.6L-4.5 0.4z"
        />
      </svg>
      <span className="cs-emblem">{children}</span>
    </div>
  )
}
