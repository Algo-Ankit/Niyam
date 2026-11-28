# Niyam brand

Round 3 of the logo. The owner asked for a symmetric, standardized, YC style startup mark and a
better logo font. The round 2 "path N" sheared its middle column into parallelograms, which read as
off balance, and its Funnel Display wordmark felt loud next to a calm interface.

## Constraints

- A square means a calendar day; cobalt (#1F45E5) means the deadline. Nothing else is cobalt.
- Symmetric on a strict grid. Crisp at 16px, memorable at 48px and up, works in one colour, light
  and dark variants.
- The nav fills the mark as the reader passes chapters (`Mark({ progress })`, 0 to 8), so the mark
  needs eight days plus the deadline without its silhouette changing.

## Directions explored

Files are in `logo-explorations/` (`r3-*`). `r3-review-sheet.png` shows each one at 16, 24, 32, 48
and 128px on light and dark, both lockups, and the nine progress steps of the chosen mark. The
`r2-*` and `direction-*` files are earlier rounds, kept for reference.

**A. Day N** (`r3-a-day-n-*`). A point symmetric pixel N on a 4 by 4 grid of days. Reads as an N,
but at small sizes it looks like a dot matrix display, and its ten days cannot carry eight chapters
plus one deadline.

**B. Gate** (`r3-b-gate-*`). Mirror symmetric: two columns of three days climb to a cobalt keystone.
A nice idea (two dates meeting at one deadline), but sparse and wide; it reads as a horseshoe or a
loader before it reads as a letter.

**C. Twin columns** (`r3-c-twin-columns-*`). Chosen. Two mirrored columns of four days joined by one
cobalt diagonal, the deadline. The figure is an N that is point symmetric about its centre.

## Why C

- Meaning: two columns of days (the program end side and the OPT side) are joined by a single
  deadline, which is what the product computes.
- Progress: exactly eight days plus the deadline. Chapters 1 to 4 climb the left column, 5 to 8
  climb the right; the diagonal is always cobalt. Only fills change, never geometry.
- Strict grid: 24 units; days 5 by 5 with 1 unit gaps and 1.25 unit corners; columns at x 1 and 18;
  the diagonal runs from x 7.5 to 12 at the top to x 12 to 16.5 at the bottom with 1 unit corners.
- Bold at small sizes: at 16px the columns read as two stems and the cobalt stroke as the diagonal,
  so the N survives even when the day gaps blur.
- One colour works because the letter is carried by the silhouette, not by the cobalt.

## Wordmark

"niyam", lowercase, in Hanken Grotesk 700 at -0.015em tracking: a calm geometric grotesk that is
already the site's body face, and its square dot on the i echoes the day square. It is outlined to
one path in every logo file and in `Wordmark` (`web/src/components/Icon.tsx`), so it never depends
on a web font. The Wordmark box is sized so that, set at the same height as the mark, its x-height
is 0.52 of the mark and centred on it: `<Mark size={24} />` beside `<Wordmark height={24} />` is the
lockup. The gap is 0.3 of the mark (8px beside a 24px mark).

## Files

`web/public/brand/`: `logo.svg` (192x48), `logo-dark.svg`, `logo-mono.svg`, `logo-mark.svg` (24x24),
`logo-mark-dark.svg`, `logo-mark-mono.svg`. Dark variants use white days and #8FA9FF for the
deadline. `web/public/favicon.svg` switches with `prefers-color-scheme`. Raster icons
(`favicon-16.png`, `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`) put
the dark mark on a navy tile so they read on light and dark tab bars and launchers. `og-image.png`
is 1200x630 rendered at 2x: the lockup, the headline, the subline and the student work record card
folding into a paper plane.

## Student work record card

The OG image draws the shared passport visual that the hero card, the scan, the plane sheet and
the PDF also follow: a 1.42 to 1 card with 20px corners, the `--guilloche` token pattern, a mono top band (NIYAM, F-1 / OPT),
the mark on a sky tile in the photo slot, mono fields, a rotated cobalt DEADLINE stamp, a two line
machine readable style strip, and the line "Niyam work record. Not an official document." It uses
example dates only and nothing that imitates an official document.

Clear space around the mark: at least one day (a fifth of the mark's height) on every side. Do not
recolour single days, rotate or reshear the mark. Prefer the outlined wordmark to live text.
