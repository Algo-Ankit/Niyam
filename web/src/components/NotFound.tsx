/**
 * NotFound: shown for any path other than "/". The app has a single route, so this is decided in
 * main.tsx from location.pathname rather than with a router. Reuses the landing plane and the
 * finale's sky panel so even a wrong link feels like the same product.
 * Story beat: none (error state). No props and no API calls.
 */
import '../styles/close.css'

import { useEffect } from 'react'

import { Icon, Mark, Wordmark } from './Icon'
import { PlaneScene } from './story/PlaneScene'

export function NotFound() {
  useEffect(() => {
    document.title = 'Page not found | Niyam'
  }, [])

  return (
    <main className="not-found">
      <div className="not-found-panel">
        <p className="not-found-code" aria-hidden="true">
          404
        </p>
        <div className="wrap not-found-grid">
          <div className="not-found-copy">
            <a href="/" className="brand" aria-label="Niyam home">
              <Mark size={24} />
              <Wordmark height={20} />
            </a>
            <p className="label not-found-tag">Error 404</p>
            <h1 className="display not-found-title">This page flew off.</h1>
            <p className="beat-lede">
              The link may be old or mistyped. Your deadlines are still one question away.
            </p>
            <div className="not-found-actions">
              <a className="btn btn-primary" href="/#ask">
                Check my deadlines
                <Icon name="forward" />
              </a>
              <a className="btn btn-secondary" href="/#how">
                How it works
              </a>
            </div>
          </div>
          <div className="not-found-art">
            <PlaneScene variant="land" />
          </div>
        </div>
      </div>
    </main>
  )
}
