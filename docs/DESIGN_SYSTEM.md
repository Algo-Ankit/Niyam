# Niyam design system

The web frontend's visual language (decision D79; pass 2 added the dense size scale, the
passport language, the twin column logo and the printable answer). Styles are split by area in
`web/src/styles/`:

| File | Holds |
|---|---|
| `tokens.css` | Color, type, size, layout, radius, shadow and motion tokens, `--guilloche` |
| `base.css` | Reset, type roles, buttons, chips, badges, fields and inputs, pills, cards, notices, focus |
| `app.css` | The answer: results, boarding pass headline, timeline, footnotes, sources, feedback |
| `ask.css` | The hero passport card, topic tabs, free text box, follow-up box, conversation row |
| `pipeline.css` | The compact scan strip for follow-ups and the recorded answer |
| `nav.css` | Floating 56px pill nav (max 1100px, 12px top offset; 10px on phones, 16px from 1440px), brand tile with logo progress, section indicator, GitHub pill, mobile menu |
| `hero.css` | Hero stage, headline reveal, day clock strip, hero sky photo (masked, parallax), fallback plane, room for the rule watch banner |
| `plane.css` | Scroll plane layer, its clouds, and the PlaneScene work record fold |
| `beats.css` | Story beats 2 to 8 (Tension, Turn, How it works, Measured, Proof, Objections) and the photo placements `.beat-photo`, `.beat-photo-duo`, `.beat-photo-lead` |
| `toolkit.css` | The Student toolkit beat: segmented tab row, panel frame, employer card stack |
| `close.css` | Close finale, runway, and the 404 view |
| `footer.css` | Inset navy footer panel |
| `print.css` | The printable answer document (imported by `PrintSheet`) |

## Principles

- One light theme. Navy ink on cool white, a white to sky blue gradient only behind headings,
  illustrations and inset panels, never as a busy backdrop for running text.
- One accent. Cobalt marks primary actions, stamps and the single "deadline" day, nothing else.
- Squares mean days. The day square is the only pixel motif: the logo, the loader, the timeline.
- Travel papers frame the data. Dates the student types live on a "student work record" card in
  a passport style, stages land as stamps, the headline deadline is a boarding pass, and the
  recorded findings sit on a departures board. Every such card says "Niyam work record. Not an
  official document." and carries no seals, flags, official names or document numbers.
- Product scale, not poster scale. Body text is 15px; only the hero headline goes past 42px.
- Motion shows cause and effect, uses `transform` and `opacity` only, pauses off screen, and
  rests in its final state under `prefers-reduced-motion` (all `--dur-*` tokens become 0).

## Color

| Token | Value | Use |
|---|---|---|
| `--paper` | `#ffffff` | Page, cards |
| `--paper-2` | `#f6f8fc` | Alternate bands, quiet fills |
| `--sky-1`, `--sky-2` | `#eef3ff`, `#d9e6ff` | Gradient stops (`--sky`, `--sky-up`), guilloche lines |
| `--line`, `--line-strong` | `#e3e8f2`, `#c9d3e6` | Borders |
| `--ink` | `#0a1630` | Text, code stages, footer panel, departures board |
| `--ink-2` | `#2a3654` | Secondary text, and any text on the gradient |
| `--muted` | `#5b6785` | Labels and hints on white only |
| `--blue`, `--blue-deep`, `--blue-soft` | `#1f45e5`, `#1734b8`, `#e8eeff` | Actions, stamps, hover, citation chips |
| `--code`, `--alert`, `--warn` (+ `-soft`) | `#0e7a5a`, `#c23a2e`, `#9a5b00` | Status only |

Every text pair is chosen to meet WCAG AA (4.5:1 for body text). `--muted` is only used on white
or `--paper-2`; text that sits on the gradient uses `--ink-2`.

`--guilloche` is an inline SVG of thin sine waves in `--sky-2` and `--line`. Passport style
cards use `background: var(--guilloche), var(--paper)`; React scenes use
`components/passport/Guilloche.tsx`.

## Type

| Role | Face | Where |
|---|---|---|
| Display | Funnel Display (variable), 700, tight tracking | Headlines 22px and up |
| Body | Hanken Grotesk (variable) | Running text, buttons, h3 and h4, the wordmark |
| Data | Fragment Mono | Dates, citations, counters, uppercase labels, machine readable strips |

All three are OFL and self hosted through @fontsource; no font request leaves the site.

| Token | Size | Use |
|---|---|---|
| `--text-xs` | 11px | Mono uppercase labels (`.label`), badges |
| `--text-sm` | 13px | Chips, hints, captions |
| `--text-md` | 15px | Body (line height 1.55), buttons |
| `--text-card` | 16px | Card titles, h3, beat ledes, the answer explanation |
| `--text-lg`, `--text-xl` | 17px, 20px | Large ledes, the hero subline |
| `--display-hero` | clamp(38px, 5vw, 68px) | Hero headline, 404 headline (`.display-hero`) |
| `--display-section` | clamp(28px, 3.2vw, 42px) | Beat and Close headlines (`.display-section`) |
| `--display-answer` | clamp(22px, 2.4vw, 28px) | The question title on an answer (`.display-answer`) |

## Space, size, shape, depth

- 4px base: `--s1` 4 through `--s24` 96.
- Layout: `--nav-h` 56px, `--stage` 880px (hero and answer column), `--ask-max` 640px (hero
  card), `--section-y` 80px (56px at 640px and below), `--card-pad` 24px (20px on phones).
  `.wrap` keeps a 16px gutter on phones.
- Controls: `--btn-h` 40px (`.btn`, 15px text), `--btn-h-sm` 34px (`.btn-small`, nav pills),
  `--chip-h` 30px, `--input-h` 40px.
- Radius: `--radius-sm` 8 (inputs, small controls), `--radius` 12, `--radius-md` 16 (`.card`),
  `--radius-lg` 20 (answer cards, beat cards, scan strip), `--radius-panel` 24, `--radius-xl` 28
  (story panels, footer, Close), `--radius-pill` (buttons, chips, badges, tags). Day squares 1
  to 2px.
- Depth: hairline borders plus `--lift` (cards) and `--lift-strong` (hero card, answer window).
  Shadows are drawn once; only their opacity changes.
- Focus: `--focus`, a white gap and a 2px cobalt ring, on every interactive element; it appears
  at once, without a transition.

## Motion

| Token | Value | Use |
|---|---|---|
| `--dur-instant` | 120ms | Focus, tab and toggle changes |
| `--dur-fast` | 140ms | Hover; buttons and chips scale to `--press-scale` (0.97) on press |
| `--dur-base` | 220ms | Panels, cross fades, nav indicator |
| `--dur-slow` | 420ms | Block reveals |
| `--stagger` | 40ms | Word and row staggers |

Stamps press on from scale 1.15 to 1 in 160ms. Easing tokens: `--ease-out`, `--ease-soft`,
`--ease-in-out`.

## Components and states

| Component | Class | Default | Hover | Focus | Active | Disabled | Loading | Error |
|---|---|---|---|---|---|---|---|---|
| Primary button | `.btn .btn-primary` | Cobalt, white text, 40px | Deep cobalt | Cobalt ring | Scales to 0.97 | Faded cobalt | Day square loader | n/a |
| Secondary button | `.btn .btn-secondary` | White, strong border | Ink border | Cobalt ring | Scales to 0.97 | Muted text | n/a | n/a |
| Ghost button | `.btn .btn-ghost` | Text only | Soft tint | Cobalt ring | Scales to 0.97 | Muted text | n/a | n/a |
| Chip | `.chip` | 30px pill, strong border | Ink border | Cobalt ring | `.is-selected` or `aria-checked` turns cobalt | 55% opacity | n/a | n/a |
| Badge | `.badge` | 24px mono pill, optional icon | n/a | n/a | n/a | n/a | n/a | n/a |
| Field | `.field`, `.field-label`, `.input` | 40px input, mono digits, native date picker | Strong border | Cobalt border and ring | n/a | Muted | n/a | Red hint after blur |
| Passport card | `.pp-card` | Navy header band over the sky photo, Guided / Free text segmented toggle, photo slot with the mark and a ghost, two column field grid, Remember my dates switch, strip | Tab tint | Cobalt ring | Selected topic tab | Submit always enabled; an attempt marks the missing fields | Scan sweep, values print, stamps land | Red "Stopped" stamp, ErrorNotice below |
| Stage stamp | `.pp-stamp` | Round cobalt stamp | n/a | n/a | Lands on a server stage event | Unlanded: hidden | Lands in order | Red |
| Scan strip | `.pipeline` | Navy sky band, stamps on a dotted route over guilloche, elapsed pill | n/a | n/a | Current stage note | n/a | Slow model note after 15s | "Stopped" |
| Boarding pass | `.pass` | Next open deadline with countdown chip and status pill, route, as of, opens, citation as gate | n/a | n/a | n/a | n/a | n/a | n/a |
| Answer actions | `.answer-actions` | Download PDF, Add to calendar, Share with your DSO as 34px secondary buttons; on phones three equal 40px buttons with one word each | Ink border | Cobalt ring | "Saved" or "Link copied" for about 2s | Calendar hidden when no dates | n/a | Share falls back to a copy-by-hand field |
| Countdown chip | `.cd` | Pill sized like `.pill`: "Closes in 12 days"; ok over 30 days, warn 8 to 30, bad 7 or fewer, mute once closed, info before it opens | n/a | n/a | n/a | n/a | n/a | n/a |
| Photo | `.photo` (`components/media`) | 20px frame, hairline, `--lift`, optional mono caption tag | n/a | n/a | n/a | n/a | Reserved space, fades in once loaded | Quiet sky fill |
| Footnote | `.fn`, `.fn-btn` | Superscript [n], numbered by first mention | Deeper tint | Cobalt ring | Opens and scrolls to source | n/a | n/a | n/a |
| Source row | `.source-head`, `.source-num` | [n] + citation + heading + chevron | n/a | Cobalt ring | Chevron turns, body opens | n/a | n/a | n/a |
| Card | `.card` | White, line border, 16px corners, lift | n/a | n/a | n/a | n/a | n/a | `.notice.bad` |
| Status pill | `.pill.tone-*` | Soft tint with square dot | n/a | n/a | n/a | n/a | n/a | `tone-bad` |
| Notice | `.notice.bad`, `.notice.warn` | Tinted top fade, icon title | n/a | n/a | n/a | n/a | n/a | Retry button |
| FAQ item | `.faq` | Rounded card, question + plus | Cobalt text | Cobalt ring | Plus becomes minus | n/a | n/a | n/a |

Story beat pieces: luggage tags and a one knob compare slider (role slider) in Tension; six
gates on a dotted route with a ticket card per stage in How it works (pinned from 1100x680, a
stacked list otherwise); a departures board of dated findings in Measured; a boarding pass
frame around the recorded answer in Proof; a comparison table that becomes one card per option
below 760px in Objections. The nav, hero card and Proof link to the GitHub repo with an "Open
source" badge.

Empty states: "No dates or facts were found in your message" (Results facts), the follow-up
hint when a conversation exists, and the 404 view (`NotFound.tsx`, plus `public/404.html`).

## Pass 3 features (`web/src/features/`)

Each feature is one folder with an `index.ts`, its components and its own stylesheet (class
prefix in brackets), built on the same tokens and base classes. None adds a dependency or a
backend route.

| Feature | Prefix | What it is |
|---|---|---|
| `calendar` | `.cal` | Add to calendar: one .ics of every dated finding, reminders 7 and 1 day before |
| `share` | `.share`, `.shared` | Share with your DSO (link with dates and question in the hash) and the Shared question banner |
| `countdown` | `.cd` | Countdown chip counted from the answer's as of date |
| `reminders` | `.remind` | Remind me menu on a rule card: Google Calendar, Outlook, .ics |
| `checklists` | `.ckl` | What to prepare under an answer, and the four lists in the toolkit |
| `freshness` | `.freshness` | Regulation freshness line (pill and footer variants) |
| `profile` | `.prof` | Remember my dates on this device switch |
| `rulewatch` | `.rw` | Rule watch banner under the nav and the toolkit panel |
| `tracker` | `.tr` | Unemployment day tracker, styled as a work record |
| `stem` | `.stem` | STEM degree check over the DHS list and CIP 2020 |
| `h1b` | `.h1b` | H-1B employer check, links to the USCIS Data Hub |
| `everify` | `.ev` | E-Verify employer check for STEM OPT |
| `casestatus` | `.cs` | Receipt number check, then the USCIS case status page |

## Student toolkit

`components/story/Toolkit.tsx`, beat 7 (`section.beat#tools`, chapter "Toolkit"), between Proof
and Questions; the chapter count is 9 (the logo's eight days are all cobalt by the Close beat).
A headline, one lede line, then a segmented tab row styled like the hero card's mode toggle:
Unemployment days, Checklists, STEM degree check, Employer checks (H-1B card, then E-Verify
card), Case status, Rule watch. WAI-ARIA tabs: one tab stop, Left, Right, Home and End move and
select, the panel is focusable and labelled by its tab. Only the open panel mounts and each
panel's code loads on first use (hover or focus warms it); panels cross fade with opacity and a
6px rise in 220ms. The frame is 960px wide so the tracker gets its two column layout; on phones
the tab row scrolls inside itself. Ask buttons in the tracker and the STEM check send their
composed question through the app's ask flow and scroll to where the answer appears.

## Placement

- Top of page: the rule watch banner floats 8px under the nav while a rule or proposed rule
  from the last 120 days is shown; the hero adds 28px (40px on phones) of top room for it.
- Hero: the Shared question banner above the card when the page opens from a share link; the
  regulation freshness line inside the status pill after "8 CFR 214.2(f)"; the Remember my
  dates switch as the last row of the guided card (not in Free text, not once scanned).
- Answer: actions row in the question card; countdown chip on the boarding pass and each rule
  card; Remind me beside each rule card's citation; What to prepare after the rule cards. The
  recorded answer offers only Download PDF (its dates are not the visitor's).
- Story: photos in Tension (calendar and departures), Questions (campus) and above Close (wing).
- Footer: the freshness line on its own line in the legal block.

## Breakpoints

- 1320px: ScrollPlane (fixed plane layer and its clouds) runs from here up without reduced
  motion. Below it, and under reduced motion, the hero and Close show `PlaneScene` fallbacks
  (`max-width: 1319px`), and the hero draws its own two clouds.
- 1024px: the centered nav links give way to the menu button.
- 760px: hero clouds hide; Objections switches to option cards.
- 640px: section padding drops to 56px, cards to 20px padding, the GitHub button moves into
  the menu, the nav sits 10px from the top.
- 1200px: the nav GitHub button drops its label.
- 480px: the answer actions become three equal one word buttons.
- Container queries inside features: the tracker goes two column from 720px of card width, the
  H-1B card from 720px, the E-Verify fields stack below 620px.

## Print (the PDF answer)

Every question answer has a Download PDF button. It marks that answer's `.print-sheet` with
`data-print-target` and calls `window.print()`; `print.css` hides everything else. A plain
browser print falls back to the recorded answer sheet (`data-print-default`, mounted by
`RecordedPrint` in the footer). The document, in order: a header with the mark, wordmark and
generated date; the title "F-1 work deadlines" and the question; the work record card
(`WorkRecord.tsx`, `.wr*`) with fields, the DEADLINE stamp and two machine readable lines; a
deadlines table (rule, date, status, citation); a static timeline; the explanation with
formatted dates and [n] footnotes; what is missing or out of scope; numbered sources quoted in
full; and "Not legal advice. Confirm with your DSO." at the foot of every page. Files:
`components/print/` (`PrintSheet`, `WorkRecord`, `RecordedPrint`, `printing.ts`).

## Logo

The mark is the "twin column N" (`Mark` in `web/src/components/Icon.tsx`), on a 24 unit grid:
two mirrored columns of four day squares joined by one cobalt diagonal, the deadline. It reads
the same rotated 180 degrees and still reads as an N at 16px. `progress` 0 to 8 fills the eight
days in writing order (up the left column, then up the right) as chapters pass in the nav; the
diagonal is always cobalt and the outline never changes. `Wordmark` is lowercase "niyam" in
Hanken Grotesk 700 at -0.015em, outlined to one path; its square i dot echoes the day square.
Set the Wordmark at the same height as the Mark (24 and 24 in the nav, footer and 404) for the
designed lockup with an 8px gap. The nav hides the wordmark on narrow phones. Reasoning and the
other directions explored: `docs/revamp/BRAND.md` and `docs/revamp/logo-explorations` (round 3
files start with `r3-`).

## Icons

Custom SVG on a 16 unit grid (`web/src/components/Icon.tsx`): play, chevron, forward, check,
cross, alert, plane, github, download, calendar, document, clock, external. No emoji and no
Unicode glyphs as icons.

## Brand assets (`web/public`)

`brand/logo.svg`, `logo-dark.svg`, `logo-mono.svg` (192x48 lockups, wordmark outlined, no font
needed), `logo-mark*.svg` (24x24), `favicon.svg` (switches colors with the browser theme),
`favicon-16.png`, `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` (the
mark on a navy tile), `og-image.png` (2400x1260: lockup, headline, an example work record card
folding into a paper plane), `site.webmanifest`, `404.html`. Photos (all CC0, credited in
`docs/revamp/CREDITS.md`): `images/hero/sky.jpg` (hero), `images/story/sky-clouds.jpg` (card
band, pipeline band, checklists, E-Verify), `departures.jpg`, `calendar.jpg`, `campus.jpg`,
`wing.jpg` (story beats). `components/media/photos.ts` is the single list with sizes and alt.

## New files in pass 2

- `components/passport/`: `PassportCard`, `Guilloche`, `Stamp`, `StageStamps`, `record.ts`
  (fields to one message), `scan.ts` (scan state context), `useElapsed`, `useOffscreenPause`.
- `components/print/`: see Print above.
- `components/story/Clouds.tsx` (ScrollPlane clouds) and `components/story/beats/`
  (`Clouds`, `DeparturesBoard`, `StageOutput`).
- `lib/format.ts` gains `formatDatesInText` (display only).
