/**
 * Icon: the small set of custom SVG icons used across the site, drawn on a 16 unit grid with 1.5 to
 * 1.8 unit strokes and round ends, the weight of the logo's days at icon size. Replaces the Unicode
 * glyphs the old UI used as icons.
 * Props: `name` picks the glyph; icons are decorative (aria-hidden) unless `title` is given.
 * Also exports the brand: Mark (the twin column N, with reading progress) and Wordmark (outlined type).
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
  // The GitHub mark (Primer Octicons mark-github, MIT), used only to link to the repository.
  github: <path fillRule="evenodd" d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" fill="currentColor" />,
  download: <path d="M8 2.5v7.5M4.8 7L8 10.2 11.2 7M3 13.5h10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />,
  calendar: (
    <>
      <rect x="2.5" y="3.5" width="11" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M2.5 6.8h11M5.5 2v3M10.5 2v3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="9" y="9" width="2.5" height="2.5" rx="0.6" fill="currentColor" />
    </>
  ),
  document: <path d="M4.5 1.8h4.8L12 4.5v8.2a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 3 12.7V3.3a1.5 1.5 0 0 1 1.5-1.5zM9 1.8v3h3M5.5 8h5M5.5 10.8h3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />,
  clock: <path d="M8 2.2a5.8 5.8 0 1 0 0 11.6A5.8 5.8 0 1 0 8 2.2zM8 5v3.2l2.2 1.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />,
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

/*
 * The Niyam mark (docs/revamp/BRAND.md): nine 4 unit days in three columns that spell an N. The
 * middle column is sheared by exactly 1/4, the amount at which its corners meet the outer columns,
 * so it reads as the diagonal. Days are listed in the order the N is written (up the left, down
 * the diagonal, up the right), so the stroke ends on the deadline, the cobalt day at the top right.
 */
const DAYS = [
  [0, 12],
  [0, 6],
  [0, 0],
  [6, 0],
  [6, 6],
  [6, 12],
  [12, 12],
  [12, 6],
  [12, 0],
] as const
const DIAGONAL = new Set([3, 4, 5])
const SHEAR = 'matrix(1 0 0.25 1 -2 0)'

/**
 * `progress` (0 to 8) turns that many of the eight other days cobalt, following the stroke of the
 * N; the nav passes the current chapter, so chapter 8 completes the letter on the deadline. Only
 * fills change, never geometry, so the silhouette stays the logo's at every step.
 */
export function Mark({ size = 24, title, progress = 0 }: { size?: number; title?: string; progress?: number }) {
  const days = DAYS.map(([x, y], i) => {
    const deadline = i === DAYS.length - 1
    const passed = !deadline && i < progress
    return (
      <rect
        key={i}
        className={deadline ? 'mark-day mark-deadline' : passed ? 'mark-day is-passed' : 'mark-day'}
        x={x}
        y={y}
        width="4"
        height="4"
        rx="0.6"
        fill={deadline || passed ? 'var(--blue)' : 'currentColor'}
      />
    )
  })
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
      {days.filter((_, i) => !DIAGONAL.has(i))}
      <g transform={SHEAR}>{days.filter((_, i) => DIAGONAL.has(i))}</g>
    </svg>
  )
}

/*
 * "Niyam" in Funnel Display 700 at -0.02em, outlined to one path so it renders identically before
 * the web font loads and matches brand/logo.svg. Units: font size 100; the box runs from the dot
 * of the i to the descender of the y, with the baseline at 70.1 and the cap top at 2.6.
 */
const WORDMARK =
  'M64 2.6L64 70.1L48.9 70.1L13.8 23.3L13.5 23.3L13.5 70.1L0 70.1L0 2.6L14.6 2.6L50.2 50.4L50.5 50.4L50.5 2.6L64 2.6ZM88.7 70.1L74.8 70.1L74.8 20.1L88.7 20.1L88.7 70.1ZM81.8 15.2Q78.6 15.2 76.4 13Q74.2 10.8 74.2 7.6Q74.2 4.4 76.4 2.2Q78.6 0 81.8 0Q84.9 0 87.1 2.2Q89.3 4.4 89.3 7.6Q89.3 10.8 87.1 13Q84.9 15.2 81.8 15.2ZM111 90.1L99.6 90.1L99.6 79L110.6 79L114.5 69.7L92.9 20.1L107.6 20.1L121.6 53.8L121.9 53.8L135.6 20.1L149.8 20.1L128.3 70.1L124.3 79.8Q122.2 84.7 119.4 87.4Q116.7 90.1 111 90.1ZM168.3 71Q159.4 71 154.4 66.7Q149.4 62.4 149.4 55.4Q149.4 48 154.6 44Q159.8 40 169.4 40L183.8 40L183.8 38.1Q183.8 30 174.1 30Q165.7 30 163.9 35.8L150.2 35.8Q151.8 27.6 157.9 23.3Q164 19.1 174.1 19.1Q185.3 19.1 191.1 24.1Q197 29.1 197 38.7L197 56.4L203.5 56.4L203.5 70.1L189.5 70.1L189.5 61.9L186 61.9Q183.4 66.3 179.1 68.6Q174.8 71 168.3 71ZM170.3 60.5Q174.3 60.5 177.3 59.1Q180.3 57.7 182 55.3Q183.8 52.9 183.8 49.9L183.8 49.2L170.1 49.2Q162.6 49.2 162.6 54.8Q162.6 57.5 164.7 59Q166.8 60.5 170.3 60.5ZM225 70.1L211.2 70.1L211.2 33.8L204.3 33.8L204.3 20.1L218.3 20.1L218.3 28.3L222 28.3Q224.7 23.9 228.9 21.5Q233.2 19.2 239.4 19.2Q245.4 19.2 249.7 21.3Q254 23.4 256.6 27.6L256.9 27.6Q262.7 19.2 274 19.2Q283.7 19.2 289.3 24.8Q295 30.4 295 40L295 70.1L281.2 70.1L281.2 42.7Q281.2 31.5 270.6 31.5Q260 31.5 260 42.7L260 70.1L246.2 70.1L246.2 42.7Q246.2 31.5 235.4 31.5Q230.3 31.5 227.6 34.3Q225 37 225 42.7L225 70.1Z'

/**
 * Wordmark: the outlined logotype in currentColor, the companion to Mark in brand lockups.
 * `height` is the rendered height in px and the width follows; decorative unless `title` is given.
 */
export function Wordmark({ height = 20, title }: { height?: number; title?: string }) {
  return (
    <svg
      viewBox="0 0 295 90.1"
      width={Math.round(((height * 295) / 90.1) * 10) / 10}
      height={height}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      <path d={WORDMARK} fill="currentColor" />
    </svg>
  )
}
