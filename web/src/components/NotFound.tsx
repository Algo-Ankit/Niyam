/**
 * NotFound: shown for any path other than "/". The app has a single route, so this is decided in
 * main.tsx from location.pathname rather than with a router. Reuses the landing plane so even a
 * wrong link feels like the same product.
 * Story beat: none (error state). No props and no API calls.
 */
import { useEffect } from 'react'

import { Mark } from './Icon'
import { PlaneScene } from './story/PlaneScene'

export function NotFound() {
  useEffect(() => {
    document.title = 'Page not found | Niyam'
  }, [])

  return (
    <main className="not-found">
      <div className="wrap not-found-grid">
        <div className="not-found-copy">
          <a href="/" className="brand" aria-label="Niyam home">
            <Mark size={22} />
            <span>Niyam</span>
          </a>
          <p className="label">Error 404</p>
          <h1 className="display beat-title">This page flew off.</h1>
          <p className="beat-lede">
            The link may be old or mistyped. Your deadlines are still one question away.
          </p>
          <a className="btn btn-primary" href="/#ask">
            Check my deadlines
          </a>
        </div>
        <div className="not-found-art">
          <PlaneScene variant="land" />
        </div>
      </div>
    </main>
  )
}
