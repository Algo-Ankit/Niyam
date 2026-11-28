/**
 * Hero: story beat 1 (Hook). A centered stage: a status pill with the regulation date, a two tone
 * headline that slides in line by line, a strip of days ticking under it, and the question box
 * (the primary CTA, passed in as children) above the fold with trust notes right beside it.
 * On wide screens the paper plane is drawn by ScrollPlane and folds as the page scrolls; on
 * phones and under reduced motion the self contained PlaneScene shows below the form instead.
 * Props: `children` is the ask form or the conversation bar; `snapshot` is the corpus date from
 * GET /api/health, or null.
 */
import type { ReactNode } from 'react'

import { formatDate } from '../lib/format'
import { ClockStrip } from './story/ClockStrip'
import { PlaneScene } from './story/PlaneScene'

const TRUST = ['No account, nothing to install', 'Every date computed by code', 'Not legal advice: confirm with your DSO']

export function Hero({ children, snapshot }: { children: ReactNode; snapshot: string | null }) {
  return (
    <header className="hero" id="top">
      <div className="hero-days" aria-hidden="true" />
      <div className="wrap hero-stage">
        <p className="hero-pill">
          <span className={snapshot ? 'live-dot' : 'hero-pill-square'} aria-hidden="true" />
          <span>OPT, STEM OPT and cap-gap</span>
          <span className="hero-pill-sep" aria-hidden="true" />
          <span className="mono">
            8 CFR 214.2(f){snapshot ? `, as of ${formatDate(snapshot)}` : ''}
          </span>
        </p>

        <h1 className="display hero-title">
          <span className="hero-line">
            <span>Your OPT clock</span>
          </span>
          <span className="hero-line hero-line-soft">
            <span>is already running.</span>
          </span>
        </h1>

        <ClockStrip />

        <p className="hero-lede">
          Tell Niyam your dates. Code works out every F-1 work deadline, and each one comes with the
          paragraph of the regulation it rests on.
        </p>

        <div className="hero-ask" id="ask">
          {children}
        </div>

        <ul className="trust-row">
          {TRUST.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        <div className="hero-art-fallback">
          <PlaneScene variant="fold" />
        </div>
      </div>
    </header>
  )
}
