/**
 * Hero: story beat 1 (Hook). A centered stage under a soft sky glow and a faint field of day
 * squares: a status pill with the regulation date, a two tone headline whose words rise out of
 * their own masks, a strip of days ticking under it, and the question box (the primary CTA,
 * passed in as children) above the fold with trust notes beneath it.
 * On wide screens the paper plane is drawn by ScrollPlane at the right of the lower hero and folds
 * as the page scrolls, so the lower content is capped to stay clear of it; on phones and under
 * reduced motion the self contained PlaneScene shows below the form instead.
 * Props: `children` is the ask form or the conversation bar; `snapshot` is the corpus date from
 * GET /api/health, or null.
 */
import { Fragment, type CSSProperties, type ReactNode } from 'react'

import { formatDate } from '../lib/format'
import { Icon } from './Icon'
import { ClockStrip } from './story/ClockStrip'
import { PlaneScene } from './story/PlaneScene'

const TRUST = ['No account, nothing to install', 'Every date computed by code', 'Not legal advice: confirm with your DSO']

// Each word carries its order so the rise staggers across both lines from one counter.
const LINES = [
  { words: ['Your', 'OPT', 'clock'], soft: false },
  { words: ['is', 'already', 'running'], soft: true },
]

const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

export function Hero({ children, snapshot }: { children: ReactNode; snapshot: string | null }) {
  let order = 0
  return (
    <header className="hero" id="top">
      <div className="hero-glow" aria-hidden="true" />
      <div className="hero-days" aria-hidden="true" />
      <div className="wrap hero-stage">
        <p className="hero-pill hero-rise" style={delay(0)}>
          <span className={snapshot ? 'live-dot' : 'hero-pill-square'} aria-hidden="true" />
          <span>OPT, STEM OPT and cap-gap</span>
          <span className="hero-pill-sep" aria-hidden="true" />
          <span className="mono">
            8 CFR 214.2(f){snapshot ? `, as of ${formatDate(snapshot)}` : ''}
          </span>
        </p>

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

        <div className="hero-clock hero-rise" style={delay(300)}>
          <ClockStrip />
        </div>

        <p className="hero-lede hero-rise" style={delay(400)}>
          Tell Niyam your dates. Code works out every F-1 work deadline, and each one comes with the
          paragraph of the regulation it rests on.
        </p>

        <div className="hero-ask hero-rise" id="ask" style={delay(480)}>
          {children}
        </div>

        <ul className="trust-row hero-rise" style={delay(600)}>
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
