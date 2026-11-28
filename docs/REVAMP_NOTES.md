# Frontend revamp notes

Working notes for the pixel, scroll driven landing revamp on branch `frontend-revamp`.
The backend is out of scope: nothing under `src/`, `tests/`, `evals/`, `data/`, `vercel.json`,
`Dockerfile` or `.github/` changes.

## 4.1 Repo map

### Frontend stack (`web/`)
- Framework: React 19.3 with TypeScript 7, single page, no router.
- Build: Vite 8 (`npm run build` runs `tsc && vite build`). Package manager: npm (`package-lock.json`).
- Styling: one plain CSS file, `web/src/styles.css` (1272 lines). Tokens on `:root`, light mode via
  `prefers-color-scheme`. No CSS framework.
- Motion: `motion` 14 (Framer Motion), wrapped in `MotionConfig reducedMotion="user"` in `App.tsx`.
- Fonts: Fraunces (headings) and Inter (body) from @fontsource.
- State: React `useState` and `useRef` in `App.tsx` only. Conversation lives in memory (D78).
- Lint: no lint script exists. CI (`.github/workflows/ci.yml`) runs `npm ci`, `npm run lint --if-present`,
  `npm run typecheck --if-present`, `npm run build` on Node 24.

### Frontend and backend boundary
- API client: `web/src/lib/api.ts`. Response types: `web/src/lib/types.ts` (mirrors `src/niyam/api.py`, D64).
- Base URL: `VITE_API_URL` at build time (`web/.env.example`), empty in dev where Vite proxies `/api`
  to `http://localhost:8000` (`web/vite.config.ts`).
- Production: `vercel.json` serves `web/` as one service and the FastAPI app as another, with
  `/api/(.*)` rewritten to the API.
- Backend CORS allows only `GET` and `POST` with the `Content-Type` header.

### API contract table (source of truth for compatibility)

| Call | Method and path | Request | Response | Auth | Used by |
|---|---|---|---|---|---|
| `fetchHealth` | `GET /api/health` | none | `{status: "ok", corpus_snapshot: "YYYY-MM-DD" or null}` | none | `App.tsx` effect, shown in `Footer` |
| `ask` | `POST /api/ask` | JSON `{message: 3..2000 chars, as_of: "YYYY-MM-DD", history?: [{question <=500, answer <=1500 or null}] max 6, prior_facts?: object}`. `history` and `prior_facts` only on follow-ups | `text/event-stream`: `event: stage` `{stage, ms}` per stage (extract, rules, retrieve, rerank, explain, verify), then `event: reply` with `Reply` or `event: error` `{code, message}`. `429` with `Retry-After` and `{detail}`, `422` on invalid body | none, rate limited per IP (60 per hour, plus a daily demo cap) | `App.tsx run()`, `AskForm`, `Pipeline`, `Results`, `ErrorNotice` |
| `sendFeedback` | `POST /api/feedback` | JSON `{trace_id: 8..128 [a-zA-Z0-9_-], helpful: bool, comment?: <=300}` | `{recorded: bool}`, `429` when limited | none | `Results.tsx FeedbackBar` (live answers only) |

All requests send only `Content-Type: application/json`. No cookies, tokens or custom headers.

### Pages and routes
- `/`: the only route. Hero with the question box, live results (pipeline tracker, answer, timeline,
  findings, facts, sources, feedback), conversation follow-ups, "Built to be wrong less often", footer.
- No 404 handling: unknown paths are served by Vercel's web service with no custom page.

### Already broken or off brief before the revamp
- Baseline `npm ci && npm run build` passes on Node 22.
- No lint script, so "lint passes" cannot be checked until one is added (not added in this revamp).
- No OG or Twitter meta tags, only an SVG favicon, no apple-touch-icon.
- Existing UI copy uses an em dash, middle dots, and Unicode glyphs as icons (section sign, sigma,
  check mark, arrows, ellipsis, play triangle, chevron). All are replaced in the revamp.
- The hero animates `filter: blur()` and the backdrop uses blurred orbs: off brief for the pixel
  rules and costly on low end devices.

## 4.2 Product truth

Niyam answers F-1 students' OPT, STEM OPT and cap-gap questions from 8 CFR 214.2(f). A language
model only reads the student's message and writes the explanation; plain code computes every date
and day count, search plus rerank picks the regulation paragraphs, and code hides any written
answer that invents a date or a citation. It is information, not legal advice.

### Real features (only these may appear in copy)
- Plain language question in, structured answer out. No account, no sign up.
- Six visible stages streamed live: Read (AI), Compute (code), Search, Rank (AI), Explain (AI), Check (code).
- Deadline rules computed in code (`src/niyam/rules/opt.py`): OPT filing window (90 days before to
  30 days after program end, and within 30 days of the DSO recommendation), latest OPT start,
  OPT completion limit (14 months), unemployment days (90, or 150 with STEM), departure or grace
  period (30 days), STEM filing window (90 days before OPT ends, within 60 days of the DSO
  recommendation), STEM period (24 months), STEM validation reports every 6 months, 12 month
  evaluation, new employer I-983, loss of employment reports, H-1B cap-gap extension.
- Timeline of every dated finding on one axis with a "today" marker.
- Status per rule: open, not open yet, upcoming, closed, passed, within limit, over limit.
- Stated assumptions where the regulation is silent, and a list of missing facts to ask for.
- Every finding and sentence links to the exact paragraph, quoted in full.
- Answer withheld, dates still shown, when the check fails.
- Follow-up questions: up to 6 turns kept in the tab only, cleared on reload.
- "Watch a recorded answer": a real reply replayed, no quota used.
- Thumbs up or down feedback with an optional note.
- Rate limit countdown, overload and network errors with retry.
- Out of scope topics flagged (H-1B beyond cap-gap, green card, taxes, visa stamping, other statuses).

### Privacy facts (for trust copy, verified in code)
- The message is sent to Gemini to extract facts and write the explanation.
- Langfuse tracing receives only the restated question and structured outcomes, never the raw
  message (`src/niyam/assistant/tracing.py`). History is never logged (D78).
- No accounts, no cookies, no server side conversation storage. Rate limit state is in memory.
- The ask box already tells students not to include SEVIS ID, passport or A-number.

### Measured numbers allowed in copy (each cites RESULTS.md)
- R14: 40 of 40 scenarios in scope correctly; deadlines shown agree with the rules engine (1.0);
  4 of 4 unanswerable questions declined. Builder written set, judge uncalibrated.
- R12: retrieval hit@1 1.000 on 35 held out questions with rerank. Builder written set.
- Caveat line is mandatory next to any of these numbers.

## 4.3 Reference analysis

buildonto.dev serves Markdown to automated browsers, so its notes come from its HTML, CSS and JS
source, not from watching it run. nuehealth.in was observed at 1280 and 375 px.

### buildonto.dev (primary)
- Type: a geometric sans for headings and body, a mono for uppercase labels, chapter bars and
  counters. No pixel font: the pixel feel comes from canvas scenes. Two tone headline (part greyed).
- Palette: warm paper and ink neutrals, one orange accent used only on the primary button, chapter
  mark pixels, score dial, cursors and scene pixels. Dark "night" bands mark mood changes. A
  highlighter tint sits under key words.
- Pixel techniques: a 3px dot field on a 10px grid behind the hero, masked to frame the headline;
  the logo (a ring of 8 squares) rebuilt from small cells in every scene; a stepped pixel skyline
  footer with parallax layers; hatch and stripe textures. Soft shadows and rounded corners frame
  the pixel art.
- Motion: the mini logo's squares light in turn as a loader; cursors and live dots blink with
  step-end; looping canvas scenes at about 32fps show before, process, after; a stepper with a
  playhead walks through stages; dials and numbers count up on view. Framer Motion, no GSAP.
  Scenes pause off screen; every canvas has a still frame for reduced motion.
- Narrative: hero, who visits, then 7 numbered chapters, each opened by a full width mono bar with
  the pixel mark and an NN/07 counter. Hard cuts between paper and night bands. Dark final CTA band.

### nuehealth.in (secondary)
- Type: one grotesk at one weight, plus a small mono in brackets for lab style labels.
- Palette: greyscale; color only for health status (improving green, needs attention red).
- Motion: a long pinned story where a dial of ticks fills over four steps; the page tone shifts
  from dark to light at How it works; smooth easing throughout, nothing stepped.
- Narrative: promise, pinned journey, how it works in three steps, app screens, bundle, video,
  comparison table, prices, FAQ, warm dark footer CTA.
- Trust: specifics instead of testimonials (counts, named items, schedule, prices up front, a
  comparison table, FAQ answers to real fears). The same CTA label and shape repeats after almost
  every section and goes full width on mobile.

### Principles we take (not the pixels)
- Motion shows cause and effect: every scene has a before, a process and an after.
- One accent, used only as a signal. Neutrals and texture do the rest.
- The brand mark is the motion language: the logo grid becomes the loader and the scenes.
- Numbered chapter bars tell people where they are and how much is left (our 8 beats are a true sequence).
- Stepped timing for machine signals (cursors, live dots, sprites, count ups); smooth easing only
  where human feedback reads better.
- Background shifts are story beats: a dark band for Tension, back to paper at the Turn.
- Prove with specifics: real numbers with R#N citations, named rules, a comparison table.
- Repeat one identical CTA wherever a visitor might be convinced: same words, same shape.
- Pause off screen animation, ship a designed still frame for reduced motion, simplify on phones.

### Direction after Checkpoint 1 feedback
- Much less pixel: no pixel font, no hard offset shadows, no graph paper. Squares appear only where
  they mean a calendar day (day cells, the logo, the loader, the live dot).
- One light theme, white to pure blue. The sky gradient is used on the hero and closing bands only,
  never behind body text. No purple.
- Fonts (chosen from four live pairings): Libre Caslon Display for headings, Hanken Grotesk for
  body, Fragment Mono for dates, citations and labels. Caslon is a classic of early American
  printing, so headings read like a formal document. All OFL, self hosted via @fontsource.
  Inter and Fraunces are removed.
- Hero scene (chosen): a hand drawn sheet of dates with the Niyam day squares folds into a paper
  plane in three steps (read, computed by code, cited and checked) and flies along the timeline.
  Lines "boil" via a displacement filter whose seed changes every 110ms. Plays once, then parks on
  the path; returns in the closing band to land on the deadline square. Reduced motion shows the
  parked plane. The sheet is generic, never a replica of a real visa or I-20.
- Tokens: white #FFFFFF, mist #F3F7FF, sky #D7E5FF, line #D9E2F0, ink #0B1B3A, muted #4A5A78,
  blue #1747E6 (actions only), code #0F7A5C, alert #C2362B. 1px borders, 6px panel corners.

### AI slop check
Common tells (purple to blue gradients, Inter as display face, centered hero plus three rounded
cards, one large radius everywhere, emoji icons, vague copy, invented stats, stock images) and the
Niyam answer to each are listed in the Checkpoint 1 review page. Sources: Laith0003/ux-skill anti
AI slop list, MindStudio, Search Engine Journal, UX Planet, SuperDesign.

## 4.4 First principles

- Core job: "Tell me my exact F-1 work deadlines from my own dates, and show me the rule."
- Core truth a visitor must believe: the dates come from code and the cited regulation, not from a
  chatbot's guess.
- Core problem: one long regulation hides a dozen clocks, and one missed date can cost a student
  their status.
- Value proposition: Niyam turns your dates into every OPT and STEM OPT deadline, computed by code
  and cited to the paragraph.

### Personas
| Persona | Context | Current workaround | Biggest frustration | Success |
|---|---|---|---|---|
| Priya, graduating MS student | Program ends in 6 weeks, DSO just recommended OPT | Emails the DSO, waits days, reads Reddit threads | Conflicting answers on when the filing window closes | Knows her exact filing window and latest start date today |
| Daniel, STEM OPT, between jobs | Laid off, counting days without work | Spreadsheet of start and end dates, counts by hand | Not sure which days count, fears passing 150 | Sees days used, days left, and the reporting deadlines |
| Mei, cap-gap student | H-1B petition filed, OPT ending | Employer's lawyer, generic search | Does not know what happens if the petition is denied | Sees the cap-gap extension and the cautious departure date, with the caveat |

### Alternatives and why Niyam is better for the first answer
- DSO email: authoritative, but slow and office hours only. Niyam gives the dates now and the
  paragraph to bring to the DSO.
- Reading 8 CFR 214.2(f): complete, but long and needs date arithmetic. Niyam does the arithmetic in code.
- Spreadsheets: easy to miscount, no rule reference.
- Generic chatbots: fast, but can state a wrong date with confidence. Niyam's model never produces
  a date, and a code check hides answers that invent one.

### Conversion
- Primary action: ask the first question (`AskForm`, `#message` on `/`). CTA label: "Check my deadlines".
- Secondary action: "Watch a recorded answer" (no quota, works offline from the API).

### Funnel
| Stage | Moved by |
|---|---|
| Visitor to Curious | Hook (the ticking 90 day clock) and Tension (a dozen clocks, one wrong date) |
| Curious to Convinced | Turn (dates snap onto one line), How it works (AI vs code), Live proof (measured numbers) |
| Convinced to Activated | Proof (real answer screen), Objections, Close CTA |

### Top objections
1. "Is this legal advice?" Killed by the Objections FAQ and the footer: no, confirm with your DSO,
   here is the paragraph to show them.
2. "What if the AI invents a date?" Killed by How it works (Check stage) and Live proof (R14).
3. "What happens to my message?" Killed by the FAQ privacy answer (facts above) and the hint
   next to the ask box.

### Success metrics after launch
Conversion rate (first question sent per visitor), scroll depth per beat, time to first question,
drop off beat, recorded answer plays. No analytics exist in the app today; adding them is a
separate decision (see Needs Backend).

## 4.5 Story beat sheet

| Beat | Goal | Copy (one line) | Visual | Motion |
|---|---|---|---|---|
| 1 Hook | Name the stakes, put the CTA above the fold | "Your OPT clock is already running." | 90 day cells, some filled, beside the question box | Squares fill in on load, static when reduced motion |
| 2 Tension | Show the chaos | "One regulation. A dozen clocks." | Day squares scattered as loose deadlines (30, 60, 90, 150 days, 6 and 12 months); a before and after slider: a confident wrong date vs a computed one | Squares drift; the wrong date is struck out |
| 3 Turn | Niyam enters, order appears | "Niyam puts every date on one line." | The loose squares settle into the real timeline bars of the recorded answer | Scroll linked snap, stepped |
| 4 How it works | Explain AI vs code | "Two jobs for AI. Everything else is code." | Six stages in a row: AI stages outlined, code stages filled, the Check stage striking out an invented date | Pinned scroll, each stage lights as you scroll |
| 5 Live proof | Momentum and evidence, honest | "Measured, not promised." | Regulation snapshot date (live from `/api/health`), R14 and R12 numbers with caveat, a looping stage ticker | Count ups, a blinking live dot only on the live snapshot |
| 6 Proof | Show the real product | "This is the answer screen." | The real `Results` view inside a browser frame, replaying the recorded answer | Typewriter explanation, timeline bars build |
| 7 Toolkit (pass 3) | Keep students coming back between questions | "Your student toolkit." | Six tools behind one tab row, each a work record card | Tabs cross fade, thumb slides |
| 8 Objections | Kill the 3 objections | "Before you ask." | FAQ plus a comparison against DSO email, reading 8 CFR, chatbots | Accordion opens smoothly |
| 9 Close | One CTA with a fresh reason | "One message. No account. Your dates." | Day squares lock into the Niyam mark | Final snap, CTA focuses the question box |

## Needs Backend (Not Done)

| Idea | Why it needs the backend |
|---|---|
| Real usage stats in the live section (questions answered today, visitors now) | No stats endpoint exists; it would need a new route and counters |
| Saved conversations or accounts | Conversations are memory only by design (D78); saving needs storage and auth |
| Deadline reminders by email | Needs user contact storage and a scheduler (calendar files and links are done in the browser, pass 3) |
| Product analytics for the success metrics | Needs an analytics service or endpoint; not added to keep the contract unchanged |

## Pass 3 features

All in `web/src/features/` unless noted. No new dependency, no backend change, no student data
sent anywhere new: the calls below carry fixed queries only.

| Feature | What it does | Data source | Limitations |
|---|---|---|---|
| Add to calendar | One .ics of every dated finding (opens and closes), reminders 7 days and 1 day before | The answer itself; file built in the browser | Not tested by importing into Google, Apple or Outlook calendars; dates before the answer's as of date are left out |
| Share with your DSO | Copies a link whose hash holds the facts and question; the link opens a Shared question banner that asks only on click | The answer itself | Clipboard can fail (a copy-by-hand field appears); the shared as of date is shown, but the check runs as of today |
| Countdown chip | "Closes in 12 days" on the boarding pass and rule cards, tone by urgency | `closes`, `opens` and the answer's `as_of` | none |
| Remind me | Per rule card: Google Calendar link, Outlook link, or a .ics | The finding | Only for live findings with a closing date on or after `as_of` |
| What to prepare | Checklists under an answer, picked from its rules; ticks saved in this browser | uscis.gov, studyinthestates.dhs.gov, ice.gov, e-verify.gov pages checked 2026-11-29 | No fee amounts; lists need a manual recheck when the sources change |
| Regulation freshness | "Text current as of" or "Amended after Niyam's copy" in the hero pill and footer | eCFR versioner API (CORS open), cached 12 hours per tab | Renders nothing while loading or when eCFR is unreachable, so the hero pill then shows no date |
| Remember my dates | Saves the guided card's topic, dates and yes boxes in localStorage while the switch is on; never the note | localStorage `niyam.profile.v1` | Off in private windows or blocked storage (the switch says so) |
| Rule watch | Banner for a rule or proposed rule from the last 120 days, plus a toolkit panel of the latest five | Federal Register API (CORS open), DHS, 8 CFR part 214, "practical training", cached 6 hours | Hidden on API failure; the panel offers Try again and a direct search link |
| Unemployment days | Counts days without a qualifying job against 90 (OPT) or 150 (STEM OPT) | Logic ported from `src/niyam/rules/opt.py`; inputs in localStorage | An estimate; the Ask button gets the cited answer |
| STEM degree check | Searches a major or CIP code against the DHS STEM list | DHS STEM list (July 22, 2024) and NCES CIP 2020, bundled as a 115 KB JSON loaded on first use | The build script was not committed; 11 retired CIP codes are flagged for the DSO |
| H-1B employer check | Opens the USCIS H-1B Employer Data Hub with the name copied | Link only, no data bundled | The hub has no search parameter, so the name is pasted by the student |
| E-Verify employer check | Opens the E-Verify employer search with the name copied; says which form needs which employer detail | Link only | The search is an embedded dashboard with no query parameter |
| Case status | Checks a receipt number's shape, copies it, opens USCIS case status | Link only | egov.uscis.gov blocks scripted checks, so the URL was confirmed from the official link only |
| Story photos (`components/media`) | Hero sky, plus calendar, departures, campus and wing photos in the story | Wikimedia Commons, CC0 (see `docs/revamp/CREDITS.md`) | none |
| Floating nav (`SiteNav`) | Back to the floating pill dock with the logo tile; Tools link to the toolkit | n/a | none |
| Visa style card (`AskForm`, `PassportCard`) | Header band over the sky photo, Guided / Free text toggle, shorter labels | n/a | none |
