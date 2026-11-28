# Niyam design system

The web frontend's visual language (decision D79). Tokens live in `web/src/styles/tokens.css`;
shared components in `web/src/styles/base.css`; the answer flow in `app.css`; the landing story
in `landing.css`.

## Principles

- One light theme. Navy ink on cool white, a white to sky blue gradient only behind headings
  and illustrations, never behind running text.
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
| `--ink` | `#0a1630` | Text, code stages, footer band |
| `--ink-2` | `#2a3654` | Secondary text, and any text on the gradient |
| `--muted` | `#5b6785` | Labels and hints on white only |
| `--blue`, `--blue-deep`, `--blue-soft` | `#1f45e5`, `#1734b8`, `#e8eeff` | Actions, hover, citation chips |
| `--code`, `--alert`, `--warn` (+ `-soft`) | `#0e7a5a`, `#c23a2e`, `#9a5b00` | Status only |

Every text pair is chosen to meet WCAG AA (4.5:1 for body text). `--muted` is only used on white
or `--paper-2`; text that sits on the gradient uses `--ink-2`.

## Type

| Role | Face | Where |
|---|---|---|
| Display | Libre Caslon Display 400 | Headlines 28px and up (`.display`) |
| Body | Hanken Grotesk (variable) | All running text, buttons, h3 and h4 |
| Data | Fragment Mono | Dates, citations, counters, uppercase labels (`.label`, `.mono`) |

All three are OFL and self hosted through @fontsource; no font request leaves the site.

## Space, shape, depth

- 4px base: `--s1` 4 through `--s24` 96.
- Radius: 4px tags, 8px buttons and inputs, 12px cards. Day squares use 1 to 2px.
- Depth: hairline borders plus `--lift` (cards) and `--lift-strong` (ask box, answer window).
- Focus: `--focus`, a white gap and a 2px cobalt ring, on every interactive element.

## Components and states

| Component | Class | Default | Hover | Focus | Active | Disabled | Loading | Error |
|---|---|---|---|---|---|---|---|---|
| Primary button | `.btn .btn-primary` | Cobalt, white text | Deep cobalt | Cobalt ring | Moves 1px down | Faded cobalt | Day square loader + "Working" | n/a |
| Secondary button | `.btn .btn-secondary` | White, strong border | Ink border | Cobalt ring | Moves 1px down | Muted text | n/a | n/a |
| Chip | `.chip` | Pill, strong border | Ink border | Cobalt ring | `aria-pressed` tints good or bad | 55% opacity | n/a | n/a |
| Ask box | `.ask-box` | Lifted card | n/a | Cobalt border and halo | n/a | Muted text | Button loader | ErrorNotice below |
| Card | `.card` | White, line border, lift | n/a | n/a | n/a | n/a | n/a | `.notice.bad` |
| Status pill | `.pill.tone-*` | Soft tint with square dot | n/a | n/a | n/a | n/a | n/a | `tone-bad` |
| Notice | `.notice.bad`, `.notice.warn` | Tinted top fade, icon title | n/a | n/a | n/a | n/a | n/a | Retry button |
| Pipeline stage | `.stage` | AI outlined, code filled, search dashed | n/a | n/a | Active: cobalt halo | Idle: muted | Elapsed timer + loader | Track turns red, "Stopped" |
| Citation | `.cite` | Mono chip on blue-soft | Deeper tint | Cobalt ring | Opens source | n/a | n/a | n/a |
| Source row | `.source-head` | Citation + heading + chevron | n/a | Cobalt ring | Chevron turns, body opens | n/a | n/a | n/a |
| FAQ item | `.faq` | Question + plus | Cobalt text | Cobalt ring | Plus becomes minus | n/a | n/a | n/a |

Empty states: "No dates or facts were found in your message" (Results facts), the follow-up
hint when a conversation exists, and the 404 view (`NotFound.tsx`, plus `public/404.html`).

## Icons

Custom SVG on the logo's 16 unit grid (`web/src/components/Icon.tsx`): play, chevron, forward,
check, cross, alert, plane, external. No emoji and no Unicode glyphs as icons.

## Brand assets (`web/public`)

`brand/logo.svg`, `logo-dark.svg`, `logo-mono.svg`, `logo-mark*.svg` (wordmark outlined, no
font needed), `favicon.svg` (switches colors with the browser theme), `favicon-16.png`,
`favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `og-image.png`
(1200x630), `site.webmanifest`. Logo explorations from Checkpoint 1 are in
`docs/revamp/logo-explorations`.
