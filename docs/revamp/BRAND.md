# Niyam brand

Round 2 of the logo. The owner's feedback was "better logo" and "the NIYAM font is not good": the
3x3 day grid with one cobalt square read as a generic calendar icon, and the wordmark changed shape
while the web font loaded.

## Constraints

- A square means a calendar day; cobalt (#1F45E5) means the deadline. Nothing else is cobalt.
- Crisp at 16px, memorable at 48px and up, works in one colour, light and dark variants.
- The nav fills the mark as the reader passes chapters (`Mark({ progress })`, 0 to 8), so the
  mark needs eight days plus the deadline, in an order that means something, without its
  silhouette changing.

## Directions explored

Files are in `logo-explorations/` (`r2-*`), with `r2-review-sheet.png` showing each one at 16, 24,
32, 48 and 128px on light and dark, both lockups, and the nine progress steps of the chosen mark.
The `direction-*` files are round 1, kept for reference.

**A. Dog-ear** (`r2-a-dog-ear-*`). Eight days, and the ninth folded over as a cobalt triangle: the
first fold of the paper plane. Crisp at 16px and keeps the eight plus one count, but it is still a
3x3 grid at heart, and at small sizes the triangle reads as a cut corner rather than a fold.

**B. Path N** (`r2-b-path-n-*`). Chosen. Three columns of days; the middle column is sheared by
exactly 1/4, the amount at which its corners meet the outer columns, so it reads as the diagonal of
an N. Written in stroke order (up the left, down the diagonal, up the right) the path of days ends
on the cobalt deadline at the top right: loose dates turned into one deadline, which is what the
product does.

**C. Crease check** (`r2-c-crease-check-*`). A sheet with a cobalt folded corner and a check mark in
the crease. Friendly and clear at every size, but a check on a document is the stock icon for "task
done", it says nothing about dates, and it has no natural eight steps for the nav progress.

## Why B

- Ownable: it is the initial, built only from the product's own unit, the day square.
- Progress is the stroke: chapter 1 to 8 draws the N, and chapter 8 arrives on the deadline. The
  silhouette never changes, only fills.
- Strict grid: 16 units, 4 unit days, 2 unit gaps, 0.6 unit corners, one 1/4 shear. At 16px the
  outer columns land on whole pixels and the N still reads; at 24px and up it is crisp.
- One colour works because the letter is carried by the silhouette, not by the cobalt.

## Wordmark

"Niyam" in Funnel Display 700, tracking -0.02em, outlined to paths in every logo file and in the
`Wordmark` component (`web/src/components/Icon.tsx`), so it never depends on the web font loading.
In the lockup the cap height is 0.6 of the mark, centred on it, and the gap is 0.32 of the mark.

## Files

`web/public/brand/`: `logo.svg` (194x48), `logo-dark.svg`, `logo-mono.svg`, `logo-mark.svg`,
`logo-mark-dark.svg`, `logo-mark-mono.svg`. Dark variants use white days and #8FA9FF for the
deadline. `web/public/favicon.svg` switches with `prefers-color-scheme`. Raster icons
(`favicon-16.png`, `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`) put
the dark mark on a navy tile so they read on light and dark tab bars and launchers. `og-image.png`
is 1200x630 rendered at 2x.

Clear space around the mark: at least one day (a quarter of the mark's height) on every side.
Do not recolour single days or rotate or reshear the mark. Prefer the outlined wordmark to live text.
