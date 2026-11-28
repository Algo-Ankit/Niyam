/**
 * Hero: story beat 1 (Hook). Names the stakes in one line, puts the question box (the primary
 * CTA, passed in as children) above the fold, and keeps three trust notes right beside it.
 * The paper plane carries the visual story; under reduced motion it rests as a parked plane.
 */
import type { ReactNode } from 'react'

import { PlaneScene } from './story/PlaneScene'

const TRUST = ['No account, nothing to install', 'Every date computed by code', 'Not legal advice: confirm with your DSO']

export function Hero({ children }: { children: ReactNode }) {
  return (
    <header className="hero" id="top">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="label hero-eyebrow">OPT, STEM OPT and cap-gap, from 8 CFR 214.2(f)</p>
          <h1 className="display hero-title">Your OPT clock is already running.</h1>
          <p className="hero-lede">
            Tell Niyam your dates. Code works out every F-1 work deadline, and each one comes with
            the paragraph of the regulation it rests on.
          </p>
          <div className="hero-ask" id="ask">
            {children}
          </div>
          <ul className="trust-row">
            {TRUST.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="hero-art">
          <PlaneScene variant="fold" />
        </div>
      </div>
    </header>
  )
}
