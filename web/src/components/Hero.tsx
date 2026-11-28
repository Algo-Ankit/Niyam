/**
 * Hero: story beat 1 (Hook). A centered, calm stage under a real sky: a soft photo of blue sky
 * and white clouds (HERO_SKY), masked and veiled so it fades into the white to blue gradient and
 * every line of text keeps AA contrast. On wide screens it drifts a little slower than the page
 * (useParallax, transform only); on phones and under reduced motion it holds still. Over it sit
 * a soft glow and a faint field of day squares, a status pill with the regulation and its
 * freshness against eCFR (features/freshness) and an "Open source" badge linking to the repository, a two tone headline whose words rise out of
 * their own masks, a strip of days ticking under it, and the question card (the primary CTA,
 * passed in as children) with trust notes beneath it. After the first question the card is
 * scanned in place, so the trust notes and the plane fallback step aside (CSS, keyed on the
 * card's data-scan) and the answer starts right under the card.
 * On wide screens the paper plane is drawn by ScrollPlane beside the lower hero; on phones and
 * under reduced motion the self contained PlaneScene shows below the card instead.
 * Props: `children` is the question card; `snapshot` is the corpus date from GET /api/health, or
 * null.
 */
import { Fragment, useRef, useState, type CSSProperties, type ReactNode } from 'react'

import { RegulationFreshness } from '../features/freshness'
import { Icon } from './Icon'
import { HERO_SKY, useParallax } from './media'
import { useOffscreenPause } from './passport/useOffscreenPause'
import { ClockStrip } from './story/ClockStrip'
import { PlaneScene } from './story/PlaneScene'

const REPO = 'https://github.com/Algo-Ankit/Niyam'
const TRUST = ['No account, nothing to install', 'Every date computed by code', 'Not legal advice: confirm with your DSO']

// Each word carries its order so the rise staggers across both lines from one counter.
const LINES = [
  { words: ['Your', 'OPT', 'clock'], soft: false },
  { words: ['is', 'already', 'running'], soft: true },
]

const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

export function Hero({ children, snapshot }: { children: ReactNode; snapshot: string | null }) {
  const ref = useRef<HTMLElement>(null)
  const skyRef = useRef<HTMLImageElement>(null)
  const [skyReady, setSkyReady] = useState(false)
  useOffscreenPause(ref)
  useParallax(skyRef)
  let order = 0
  return (
    <header ref={ref} className="hero" id="top">
      {/* The sky fades in once decoded; until then the hero shows its plain gradient. */}
      <div className="hero-sky" data-ready={skyReady ? 'true' : 'false'} aria-hidden="true">
        <img
          ref={skyRef}
          className="hero-sky-img"
          src={HERO_SKY.src}
          width={HERO_SKY.width}
          height={HERO_SKY.height}
          alt=""
          decoding="async"
          onLoad={() => setSkyReady(true)}
        />
      </div>
      <div className="hero-glow" aria-hidden="true" />
      <div className="hero-days" aria-hidden="true" />

      <div className="wrap hero-stage">
        <div className="hero-pill hero-rise" style={delay(0)}>
          <span className={snapshot ? 'live-dot' : 'hero-pill-square'} aria-hidden="true" />
          <span>OPT, STEM OPT and cap-gap</span>
          <span className="hero-pill-sep" aria-hidden="true" />
          <span className="hero-pill-cfr mono">8 CFR 214.2(f)</span>
          {/* Niyam's copy of the regulation against the latest eCFR amendment; renders nothing
              while loading or when eCFR cannot be reached. */}
          <RegulationFreshness snapshot={snapshot} />
          <a className="hero-oss" href={REPO} target="_blank" rel="noopener noreferrer">
            <Icon name="github" />
            Open source
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>

        <h1 className="display hero-title">
          {LINES.map((line, l) => (
            <Fragment key={l}>
              {l > 0 && ' '}
              <span className={line.soft ? 'hero-line hero-line-soft' : 'hero-line'}>
                {line.words.map((word, w) => {
                  const last = l === LINES.length - 1 && w === line.words.length - 1
                  return (
                    <Fragment key={word}>
                      {w > 0 && ' '}
                      <span className="hero-word">
                        <span style={{ '--w': order++ } as CSSProperties}>
                          {word}
                          {/* The full stop is drawn as the cobalt deadline square; the text stays a period. */}
                          {last && <span className="hero-stop">.</span>}
                        </span>
                      </span>
                    </Fragment>
                  )
                })}
              </span>
            </Fragment>
          ))}
        </h1>

        <div className="hero-clock hero-rise" style={delay(180)}>
          <ClockStrip />
        </div>

        <p className="hero-lede hero-rise" style={delay(220)}>
          Tell Niyam your dates. Code works out every F-1 work deadline, and each one comes with the
          paragraph of the regulation it rests on.
        </p>

        <div className="hero-ask hero-rise" id="ask" style={delay(260)}>
          {children}
        </div>

        <ul className="trust-row hero-rise" style={delay(320)}>
          {TRUST.map((item) => (
            <li key={item}>
              <Icon name="check" />
              {item}
            </li>
          ))}
        </ul>

        <div className="hero-art-fallback">
          <PlaneScene variant="fold" />
        </div>
      </div>
    </header>
  )
}
