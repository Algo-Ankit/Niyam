/**
 * Icon: the small set of custom SVG icons used across the site, drawn on the same 16 unit grid as
 * the logo so they share its weight. Replaces the Unicode glyphs the old UI used as icons.
 * Props: `name` picks the glyph; icons are decorative (aria-hidden) unless `title` is given.
 * Story beat: none, shared by every screen. No data contract.
 */

const PATHS = {
  play: <path d="M5 3.5v9l7-4.5z" fill="currentColor" />,
  chevron: <path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />,
  forward: <path d="M3 8h9.5M9 4.5L12.5 8 9 11.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />,
  check: <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />,
  cross: <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />,
  alert: (
    <>
      <path d="M8 2.5l6 11H2z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M8 6.5v3.2M8 11.4v.1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  plane: <path d="M14.5 2L1.5 7.2l4.6 1.6L8 14l2-4.1 4.5-7.9zM6.1 8.8L14.5 2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />,
  external: <path d="M9.5 2.5h4v4M13.5 2.5L7.5 8.5M12 9.5v4h-9.5V4H6.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />,
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, title, className = 'icon' }: { name: IconName; title?: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  )
}

/**
 * The Niyam mark: nine days in order, the cobalt one is the date that matters (logo direction B).
 * `progress` (0 to 8) turns that many of the other eight days cobalt in reading order; the nav uses
 * it to show how many story chapters the reader has passed without changing the logo's shape.
 */
export function Mark({ size = 24, title, progress = 0 }: { size?: number; title?: string; progress?: number }) {
  const cells = []
  let order = 0
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const deadline = row === 1 && col === 2
      const passed = !deadline && order++ < progress
      cells.push(
        <rect
          key={`${row}-${col}`}
          className={deadline ? 'mark-day mark-deadline' : passed ? 'mark-day is-passed' : 'mark-day'}
          x={col * 6}
          y={row * 6}
          width="4"
          height="4"
          rx="0.5"
          fill={deadline || passed ? 'var(--blue)' : 'currentColor'}
        />,
      )
    }
  }
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      {cells}
    </svg>
  )
}
