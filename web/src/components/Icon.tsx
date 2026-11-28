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
 * The Niyam mark (docs/revamp/BRAND.md), on a 24 unit grid: two mirrored columns of four 5 unit
 * days (1 unit gaps) joined by one cobalt diagonal, the deadline, so the figure is an N that is
 * point symmetric about its centre. Days are listed in the order the N is written: up the left
 * column, then up the right column; the diagonal between them is the deadline.
 */
const DAYS = [
  [1, 18.5],
  [1, 12.5],
  [1, 6.5],
  [1, 0.5],
  [18, 18.5],
  [18, 12.5],
  [18, 6.5],
  [18, 0.5],
] as const
const DEADLINE = 'M7.733 1.692A1 1 0 0 1 8.715 0.5L11.177 0.5A1 1 0 0 1 12.158 1.308L16.267 22.308A1 1 0 0 1 15.285 23.5L12.823 23.5A1 1 0 0 1 11.842 22.692Z'

/**
 * `progress` (0 to 8) turns that many days cobalt in writing order; the nav passes the current
 * chapter, so chapter 8 fills both columns and the whole N reads as the deadline. Only fills
 * change, never geometry, so the silhouette stays the logo's at every step.
 */
export function Mark({ size = 24, title, progress = 0 }: { size?: number; title?: string; progress?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      {DAYS.map(([x, y], i) => {
        const passed = i < progress
        return (
          <rect
            key={i}
            className={passed ? 'mark-day is-passed' : 'mark-day'}
            x={x}
            y={y}
            width="5"
            height="5"
            rx="1.25"
            fill={passed ? 'var(--blue)' : 'currentColor'}
          />
        )
      })}
      <path className="mark-day mark-deadline" d={DEADLINE} fill="var(--blue)" />
    </svg>
  )
}

/*
 * "niyam" in Hanken Grotesk 700 at -0.015em, outlined to one path so it renders identically before
 * the web font loads and matches brand/logo.svg. Units: font size 100. The box is sized so the
 * x-height is 0.52 of the box height and centred in it, so a Wordmark given the same height as the
 * Mark beside it forms the brand lockup with plain vertical centring.
 */
const WORDMARK_W = 255
const WORDMARK_H = 94.808
const WORDMARK =
  'M12.5 72.05L0 72.05L0 22.75L12.5 22.75L12.5 29.35Q13.3 28.05 14.3 26.95Q16.8 24.25 20.1 23Q23.4 21.75 26.9 21.75Q35.3 21.75 40.05 26.5Q44.8 31.25 44.8 39.85L44.8 72.05L32.3 72.05L32.3 44.45Q32.3 38.25 30.1 35.4Q27.9 32.55 23.2 32.55Q19.6 32.55 17.25 34.2Q14.9 35.85 13.7 39.35Q12.5 42.85 12.5 48.45L12.5 72.05ZM67.2 72.05L54.8 72.05L54.8 22.75L67.2 22.75L67.2 72.05ZM67.7 15.15L54.4 15.15L54.4 2.35L67.7 2.35L67.7 15.15ZM95.4 92.45L81.9 92.45L91.9 68.25L73.3 22.75L86.9 22.75L98.5 55.85L110.3 22.75L123.7 22.75L95.4 92.45ZM172.3 72.05L160.9 72.05L160 65.75Q159.7 66.25 159.3 66.75Q156.6 70.05 153.2 71.55Q149.8 73.05 146 73.05Q140.6 73.05 136.35 71.05Q132.1 69.05 129.65 65.35Q127.2 61.65 127.2 56.85Q127.2 52.55 128.95 49.5Q130.7 46.45 133.6 44.85Q136.1 43.35 139.15 42.75Q142.2 42.15 145.7 42.15L159.9 42.15L159.9 40.95Q159.9 36.55 157.15 34.4Q154.4 32.25 149.7 32.25Q145.8 32.25 141.75 33.8Q137.7 35.35 134.6 38.15L128.3 29.65Q133.5 25.45 138.95 23.6Q144.4 21.75 150.7 21.75Q160.9 21.75 166.6 26.85Q172.3 31.95 172.3 40.95L172.3 72.05ZM159.9 51.75L159.9 51.35L147.5 51.35Q145.9 51.35 144.35 51.6Q142.8 51.85 141.7 52.75Q140.7 53.45 140.2 54.5Q139.7 55.55 139.7 56.85Q139.7 59.65 141.9 61.35Q144.1 63.05 147.8 63.05Q151.1 63.05 153.85 61.6Q156.6 60.15 158.25 57.6Q159.9 55.05 159.9 51.75ZM194.9 72.05L182.4 72.05L182.4 22.75L194.9 22.75L194.9 29.35Q196.5 26.55 198.7 24.95Q201 23.25 203.55 22.5Q206.1 21.75 208.6 21.75Q212.5 21.75 216 23.2Q219.5 24.65 222.1 28.15Q222.5 28.65 222.8 29.15Q225.6 25.25 229.3 23.45Q233 21.75 237.2 21.75Q243.5 21.75 247.4 24.55Q251.3 27.35 253.15 31.7Q255 36.05 255 40.95L255 72.05L242.6 72.05L242.6 43.95Q242.6 40.25 241.65 37.7Q240.7 35.15 238.9 33.85Q237.1 32.55 234.2 32.55Q231.2 32.55 229.1 34.15Q227 35.75 225.95 38.95Q224.9 42.15 224.9 47.15L224.9 72.05L212.5 72.05L212.5 43.75Q212.5 38.15 210.45 35.35Q208.4 32.55 204.5 32.55Q201.4 32.55 199.25 34.15Q197.1 35.75 196 38.95Q194.9 42.15 194.9 47.15L194.9 72.05Z'

/**
 * Wordmark: the outlined logotype in currentColor, the companion to Mark in brand lockups.
 * `height` is the rendered height in px (use the Mark's size for the standard lockup) and the width
 * follows; decorative unless `title` is given.
 */
export function Wordmark({ height = 20, title }: { height?: number; title?: string }) {
  return (
    <svg
      viewBox={`0 0 ${WORDMARK_W} ${WORDMARK_H}`}
      width={Math.round(((height * WORDMARK_W) / WORDMARK_H) * 10) / 10}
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
