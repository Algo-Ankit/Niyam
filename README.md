<p align="center">
  <img src="web/public/brand/logo.svg" alt="Niyam" width="220" />
</p>

<p align="center"><strong>Your F-1 work deadlines, computed by code and cited to the regulation.</strong></p>

<p align="center">
  <a href="https://github.com/Algo-Ankit/Niyam/actions/workflows/ci.yml"><img src="https://github.com/Algo-Ankit/Niyam/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0a1630" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/python-3.12-1f45e5" alt="Python 3.12" />
  <img src="https://img.shields.io/badge/react-19-1f45e5" alt="React 19" />
  <img src="https://img.shields.io/badge/vite-8-1f45e5" alt="Vite 8" />
</p>

<p align="center">
  <a href="https://niyam-flame.vercel.app"><strong>Open the live demo</strong></a>
</p>

![Niyam landing page: "Your OPT clock is already running." with the question box and the paper plane](docs/revamp/screenshots/landing-desktop.png)

> Information from 8 CFR 214.2(f), not legal advice. Confirm every deadline with your DSO.

## The problem

An F-1 student on OPT juggles a dozen clocks: filing windows, a 90 day unemployment limit,
STEM reports every 6 months. They all live in one long regulation and need date arithmetic
that is easy to get wrong. A chatbot that sounds right can be confidently wrong by a month.

## Who it is for

| Persona | Situation | What Niyam gives them |
|---|---|---|
| Graduating student | Program ends soon, DSO just recommended OPT | The exact filing window and latest start date |
| STEM OPT holder between jobs | Counting days without work | Days used, days left, and the reports now due |
| Cap-gap student | H-1B petition filed, OPT ending | The cap-gap extension and the cautious departure date |

## How it answers

```mermaid
flowchart LR
  S([Student's message]) --> X[Read<br/>Niyam Intelligence extracts dates]
  X --> R[Compute<br/>code applies the rules]
  R --> Q[Search and rank<br/>8 CFR 214.2 f paragraphs]
  Q --> E[Explain<br/>Niyam Intelligence writes from those paragraphs only]
  E --> C{Check<br/>code}
  C -->|passes| A([Dates, rules, citations, explanation])
  C -->|invented date or citation| H([Dates and rules only,<br/>explanation withheld])
```

A language model never produces a date or a day count. It reads the message and writes the
explanation; plain Python computes every deadline, and code checks the explanation before
anyone sees it.

## Key features

| Feature | What you see |
|---|---|
| Plain language in, structured answer out | Type your dates; no account, no form |
| Live six stage tracker | Read, Compute, Search, Rank, Explain, Check, each with its timing |
| Deadlines computed in code | OPT filing window, latest start, 14 month limit, 90 or 150 unemployment days, STEM filing, reports and evaluation, cap-gap |
| A timeline drawn to scale | Every dated rule on one axis with a "today" marker |
| Every rule cited | Tap a citation to read the exact paragraph of 8 CFR 214.2(f) |
| Stated assumptions and missing facts | Where the regulation is silent, and what to tell Niyam next |
| Answers withheld when unsafe | If the explanation invents a date or a source, only the computed dates are shown |
| Follow-up questions | Up to 6 turns, kept in the tab only and cleared on reload |
| Recorded answer | A real reply replayed, so the demo works even when the free quota is used up |
| Guided or free text | A visa style work record card: pick a topic and fill one to three dates, or write it in your own words |
| Answer actions | Download a professional PDF, add every deadline to your calendar (.ics), share the question with your DSO by link |
| Countdowns and reminders | "Closes in 12 days" on each deadline, plus one tap Google, Outlook or .ics reminders |
| What to prepare | Checklists for OPT, STEM OPT, reporting and cap-gap, each item linked to its official page |

### Student toolkit

| Tool | What it does | Data |
|---|---|---|
| Unemployment days | Counts used and remaining days with the same rules as `rules/opt.py` | Your inputs, kept in this browser |
| STEM degree check | Searches majors and CIP codes against the DHS STEM list | DHS STEM list (2024) and NCES CIP 2020 |
| Employer checks | How to read the H-1B Employer Data Hub, and the E-Verify employer search for STEM OPT | Official USCIS and E-Verify pages |
| Case status | Checks a receipt number's format and opens the official USCIS case status page | Nothing stored or sent |
| Rule watch | Recent DHS rules and proposed rules on practical training | Federal Register API |
| Regulation freshness | Whether 8 CFR 214.2 changed after Niyam's copy | eCFR versioner API |

<p align="center">
  <img src="docs/revamp/screenshots/landing-mobile.png" alt="Niyam on a phone" width="280" />
</p>

## Measured, not promised

| What was measured | Result | Source |
|---|---|---|
| Whole pipeline, 40 scenarios: kept to the right scope | 40 of 40 | R14 |
| In-scope answers judged correct (judge not yet calibrated) | 27 of 30 | R14 |
| Held out retrieval questions with the right paragraph first | 35 of 35 | R12 |

Every number has an entry in [RESULTS.md](RESULTS.md) with the command and commit that produced
it. Test sets are builder written and await owner review. Full detail, including the weaker
edge-case results, is in [docs/TECHNICAL.md](docs/TECHNICAL.md) and [docs/results.md](docs/results.md).

## Tech stack

| Layer | Tools |
|---|---|
| Web | React 19, TypeScript 7, Vite 8, `motion`, plain CSS tokens, self hosted fonts |
| API | FastAPI with server-sent events, per IP rate limiting |
| Models | Gemini (fact extraction, explanation, reranking), Gemma as eval judge |
| Retrieval | Postgres with pgvector (Neon) |
| Observability | Langfuse traces and visitor feedback |
| Quality | pytest, ruff, mypy `--strict`, offline eval gate in CI |
| Hosting | Vercel (web and API services), container image on GHCR |

## Architecture

```mermaid
flowchart LR
  B[Browser<br/>web/] -->|GET /api/health| API[FastAPI<br/>src/niyam/api.py]
  B -->|POST /api/ask<br/>SSE stage, reply, error| API
  B -->|POST /api/feedback| API
  API --> P[Pipeline<br/>assistant/pipeline.py]
  P --> G[Gemini]
  P --> RE[Rules engine<br/>rules/opt.py]
  P --> DB[(Postgres + pgvector)]
  API -.->|traces, scores| LF[Langfuse]
```

The web app talks to the API through three calls only, defined in `web/src/lib/api.ts`. In
development Vite proxies `/api` to `localhost:8000`; in production the origin comes from
`VITE_API_URL` and Vercel routes `/api/*` to the API service.

## Getting started

**Prerequisites:** bash, Node 22 or newer, a Gemini API key (free tier), and a Postgres database
with pgvector (Neon free tier works). The Python toolchain is repo-local; nothing is installed
globally.

```bash
bash scripts/bootstrap.sh
```

```bash
cp .env.example .env
```

Fill in `.env` using the existing variable names: `GEMINI_API_KEY`, `DATABASE_URL`,
`DECISION_PROVIDER`, `DECISION_BUDGET_USD`, `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`,
`LANGFUSE_HOST`, `LANGFUSE_TRACING`, `DEMO_DAILY_CAP`. For a production web build, set
`VITE_API_URL` (see `web/.env.example`).

**Run the backend** (here `uv` is `.tools/bootstrap/bin/uv`, or `.tools/bootstrap/Scripts/uv.exe`
on Windows):

```bash
uv run niyam index
```

```bash
uv run uvicorn niyam.api:create_app --factory --port 8000
```

**Run the frontend** at `http://localhost:5173`:

```bash
npm ci --prefix web
```

```bash
npm run dev --prefix web
```

**Build** the frontend (type checks first):

```bash
npm run build --prefix web
```

The command line works too: `uv run niyam ask "My program ended 2026-05-15 ..." --as-of 2026-11-16`.
All commands are listed in [docs/TECHNICAL.md](docs/TECHNICAL.md#commands).

## Project structure

```
src/niyam/        API, pipeline, rules engine, retrieval, model layer, evals (Python)
web/              the website: React + TypeScript + Vite
  src/components/ answer flow (AskForm, Pipeline, Results, Timeline, Sources)
  src/components/story/  landing story beats and the paper plane
  src/styles/     design tokens and component styles
  public/         logo set, favicons, OG image
data/             processed regulation corpus and verified learned corrections
evals/, results/  eval sets and the raw output of every measurement
docs/             technical reference, design system, results report
DECISIONS.md      append-only log of design decisions
RESULTS.md        append-only log of measurements
```

## Design system

The site uses one light theme: navy ink on cool white, a white to sky blue gradient on the hero
and closing bands, and a single cobalt accent kept for actions and the "deadline" day. Pixels
appear only where they mean a calendar day: the logo, the loader, the timeline. Headings are set
in Libre Caslon Display, body text in Hanken Grotesk, and dates and citations in Fragment Mono.
Tokens live in `web/src/styles/tokens.css`; every component and its states are documented in
[docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).

![The story beats: the problem, a guess against the computed answer, and the timeline](docs/revamp/screenshots/landing-story.png)

## Roadmap (planned)

- Owner review of the eval sets and human calibration of the answer judge
- Better decline and referral completeness on the independent edge sets
- A real usage stats endpoint, so the landing page can show live activity
- Deadline reminders by email or calendar (needs storage and a scheduler)
- Saved conversations, which would need accounts and storage

## Contributing

Each design decision goes into `DECISIONS.md` in the same
commit, and any number in docs or code must cite its `RESULTS.md` entry. Before a pull request,
run the backend suite (`uv run ruff check . && uv run ruff format --check . && uv run mypy && uv run pytest`)
and `npm run build --prefix web`.

## License

MIT. See [LICENSE](LICENSE). The regulation text is a US government work in the public domain.
