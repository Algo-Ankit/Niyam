/**
 * SiteNav: the floating top bar. Logo, three in-page links with the current section marked, the
 * regulation snapshot date as a trust chip, and the primary CTA, so "Check my deadlines" is one
 * click away at every scroll depth. Eight day squares under the bar fill as the reader moves
 * through the eight story chapters.
 * Props: `onAsk` focuses whichever question box is live; `snapshot` is the corpus date from
 * GET /api/health (null until it answers, then the chip shows it).
 */
import { useEffect, useRef, useState } from 'react'

import { formatDate } from '../../lib/format'
import { Icon, Mark } from '../Icon'
import { CHAPTER_COUNT } from './Chapter'

const LINKS = [
  { href: '#how', label: 'How it works', chapter: 4 },
  { href: '#proof', label: 'See an answer', chapter: 6 },
  { href: '#faq', label: 'Questions', chapter: 7 },
]

/** The chapter whose top has passed 40% of the viewport; the hero counts as chapter 1. */
function useCurrentChapter(): number {
  const [chapter, setChapter] = useState(1)
  useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      const marks = document.querySelectorAll<HTMLElement>('header.hero, section.beat')
      const line = window.innerHeight * 0.4
      let current = 1
      marks.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= line) current = i + 1
      })
      setChapter(Math.min(CHAPTER_COUNT, current))
    }
    // One measurement per frame at most, however fast the scroll events arrive.
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])
  return chapter
}

function useScrolled(offset = 12): boolean {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > offset)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [offset])
  return scrolled
}

export function SiteNav({ onAsk, snapshot }: { onAsk: () => void; snapshot: string | null }) {
  const chapter = useCurrentChapter()
  const scrolled = useScrolled()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuButton.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  function ask() {
    setMenuOpen(false)
    onAsk()
  }

  return (
    <div className={`site-nav${scrolled ? ' is-scrolled' : ''}${menuOpen ? ' is-open' : ''}`}>
      <div className="site-nav-shell">
        <nav className="site-nav-bar" aria-label="Main">
          <a href="#top" className="brand" aria-label="Niyam, back to top">
            <Mark size={22} />
            <span>Niyam</span>
          </a>

          <ul className="site-nav-links">
            {LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={chapter === link.chapter ? 'is-current' : undefined}
                  aria-current={chapter === link.chapter ? 'location' : undefined}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="site-nav-end">
            {snapshot && (
              <span className="nav-chip" title="Date of the regulation text Niyam reads, from the live API">
                <span className="live-dot" aria-hidden="true" />
                <span className="mono">8 CFR 214.2(f)</span>
                <span className="nav-chip-date">{formatDate(snapshot)}</span>
              </span>
            )}
            <button type="button" className="btn btn-primary btn-small nav-cta" onClick={ask}>
              Check my deadlines
              <Icon name="forward" />
            </button>
            <button
              ref={menuButton}
              type="button"
              className="nav-menu-button"
              aria-expanded={menuOpen}
              aria-controls="site-nav-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="sr-only">{menuOpen ? 'Close menu' : 'Open menu'}</span>
              <span className="nav-menu-icon" aria-hidden="true">
                <i />
                <i />
              </span>
            </button>
          </div>
        </nav>

        <div className="chapter-track" aria-hidden="true">
          {Array.from({ length: CHAPTER_COUNT }, (_, i) => (
            <i key={i} className={i < chapter ? 'is-passed' : undefined} />
          ))}
        </div>

        <div id="site-nav-menu" className="site-nav-menu" hidden={!menuOpen}>
          <ul>
            {LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} onClick={() => setMenuOpen(false)}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          {snapshot && (
            <p className="small muted">
              <span className="live-dot" aria-hidden="true" /> Regulation text as of {formatDate(snapshot)}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
