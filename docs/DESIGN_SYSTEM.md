# Niyam design system

The web frontend's visual language (decision D79). Styles are split by area in
`web/src/styles/`:

| File | Holds |
|---|---|
| `tokens.css` | Color, type, space, radius and shadow tokens |
| `base.css` | Reset, type roles, buttons, chips, pills, cards, notices, focus |
| `app.css` | Brand lockup and the answer flow (pipeline, results, timeline, sources, feedback) |
| `ask.css` | The question box console and the follow-up session bar |
| `nav.css` | Floating pill nav, brand tile, mobile menu, logo progress |
| `hero.css` | Hero stage, headline reveal, day clock strip |
| `plane.css` | Scroll plane layer and the PlaneScene illustrations |
| `beats.css` | Story beats 2 to 7 (Tension, Turn, How it works, Measured, Proof, Objections) |
| `close.css` | Close finale, runway, and the 404 view |
| `footer.css` | Inset navy footer panel |

## Principles

- One light theme. Navy ink on cool white, a white to sky blue gradient only behind headings,
  illustrations and inset panels, never as a busy backdrop for running text.
- One accent. Cobalt marks primary actions and the single "deadline" square, nothing else.
- Squares mean days. The only pixel motif is the day square: the logo, the loader, the live
  dot, the timeline. Everything else is a calm, modern interface.
- Motion shows cause and effect, uses `transform` and `opacity` only, pauses off screen, and
  rests in its final state under `prefers-reduced-motion`.

## Color

| Token | Value | Use |
|---|---|---|
| `--paper` | `#ffffff` | Page, cards |
| `--paper-2` | `#f6f8fc` | Alternate bands, quiet fills |
| `--sky-1`, `--sky-2` | `#eef3ff`, `#d9e6ff` | Gradient stops (`--sky`, `--sky-up`) |
| `--line`, `--line-strong` | `#e3e8f2`, `#c9d3e6` | Borders |
| `--ink` | `#0a1630` | Text, code stages, footer panel |
| `--ink-2` | `#2a3654` | Secondary text, and any text on the gradient |
| `--muted` | `#5b6785` | Labels and hints on white only |
| `--blue`, `--blue-deep`, `--blue-soft` | `#1f45e5`, `#1734b8`, `#e8eeff` | Actions, hover, citation chips |
| `--code`, `--alert`, `--warn` (+ `-soft`) | `#0e7a5a`, `#c23a2e`, `#9a5b00` | Status only |

Every text pair is chosen to meet WCAG AA (4.5:1 for body text). `--muted` is only used on white
or `--paper-2`; text that sits on the gradient uses `--ink-2`.

## Type

| Role | Face | Where |
|---|---|---|
| Display | Funnel Display (variable), 700, tight tracking | Headlines 28px and up (`.display`) |
| Body | Hanken Grotesk (variable) | All running text, buttons, h3 and h4 |
| Data | Fragment Mono | Dates, citations, counters, uppercase labels (`.label`, `.mono`) |

All three are OFL and self hosted through @fontsource; no font request leaves the site.

## Space, shape, depth

- 4px base: `--s1` 4 through `--s24` 96.
- Radius tokens: `--radius-sm` 8, `--radius` 12, `--radius-lg` 20, `--radius-xl` 28. Small
  controls and inputs use 8, cards 12, story panels and answer cards 20, and the question box
  console, footer panel and Close panel 28. Buttons, the nav bar, tags and chips are full pills.
  Day squares use 1 to 2px.
- Depth: hairline borders plus `--lift` (cards) and `--lift-strong` (question box, answer
  window). Shadows are drawn once; only their opacity changes.
- Focus: `--focus`, a white gap and a 2px cobalt ring, on every interactive element.

## Components and states

| Component | Class | Default | Hover | Focus | Active | Disabled | Loading | Error |
|---|---|---|---|---|---|---|---|---|
| Primary button | `.btn .btn-primary` | Cobalt, white text | Deep cobalt | Cobalt ring | Moves 1px down | Faded cobalt | Day square loader + "Working" | n/a |
| Secondary button | `.btn .btn-secondary` | White, strong border | Ink border | Cobalt ring | Moves 1px down | Muted text | n/a | n/a |
| Chip | `.chip` | Pill, strong border | Ink border | Cobalt ring | `aria-pressed` tints good or bad | 55% opacity | n/a | n/a |
| Question box | `.ask-box` | Console card: example tab row, textarea, bottom bar | Tab tint | Cobalt border and halo | Example in the box shows as the selected tab | Muted text | Button loader | ErrorNotice below |
| Card | `.card` | White, line border, lift | n/a | n/a | n/a | n/a | n/a | `.notice.bad` |
| Status pill | `.pill.tone-*` | Soft tint with square dot | n/a | n/a | n/a | n/a | n/a | `tone-bad` |
| Notice | `.notice.bad`, `.notice.warn` | Tinted top fade, icon title | n/a | n/a | n/a | n/a | n/a | Retry button |
| Pipeline stage | `.stage` | AI outlined, code filled, search dashed | n/a | n/a | Active: cobalt halo | Idle: muted | Elapsed timer + loader | Track turns red, "Stopped" |
| Citation | `.cite` | Mono chip on blue-soft | Deeper tint | Cobalt ring | Opens source | n/a | n/a | n/a |
| Source row | `.source-head` | Citation + heading + chevron | n/a | Cobalt ring | Chevron turns, body opens | n/a | n/a | n/a |
| FAQ item | `.faq` | Rounded card, question + plus | Cobalt text | Cobalt ring | Plus becomes minus, answer fades in | n/a | n/a | n/a |

Empty states: "No dates or facts were found in your message" (Results facts), the follow-up
hint when a conversation exists, and the 404 view (`NotFound.tsx`, plus `public/404.html`).

## Logo

The mark is the "path N" (`Mark` in `web/src/components/Icon.tsx`): nine 4 unit day squares on
the 16 unit grid, with the middle column sheared by 1/4 so the squares spell an N. Read in the
order the N is written (up, diagonally down, up), the path ends on the cobalt deadline square at
the top right. In the nav the days fill along that stroke as chapters 1 to 8 pass; the outline
never changes, only fills do. `Wordmark` is "Niyam" in Funnel Display 700 at -0.02em, outlined
to one path, so it never waits on the web font. The lockup gap is 0.32 of the mark (8px beside a
24px mark). The nav sets the mark in a round sky tile (`.brand-tile`) and hides the wordmark at
430px and below. Reasoning and the other directions explored: `docs/revamp/BRAND.md`.

## Icons

Custom SVG on the logo's 16 unit grid (`web/src/components/Icon.tsx`): play, chevron, forward,
check, cross, alert, plane, external. No emoji and no Unicode glyphs as icons.

## Brand assets (`web/public`)

`brand/logo.svg`, `logo-dark.svg`, `logo-mono.svg` (194x48 lockups, wordmark outlined, no
font needed), `logo-mark*.svg`, `favicon.svg` (switches colors with the browser theme),
`favicon-16.png`, `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`
(white mark on a navy tile), `og-image.png` (1200x630 layout rendered at 2x),
`site.webmanifest`, `404.html`. Logo explorations from both rounds are in
`docs/revamp/logo-explorations` (round 2 files start with `r2-`).
