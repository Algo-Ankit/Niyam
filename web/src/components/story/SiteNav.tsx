/**
 * SiteNav: the floating top bar. Logo, three in-page links with the current section marked, a
 * quiet "Watch a demo" action and the primary CTA, so "Check my deadlines" is one click away at
 * every scroll depth. The logo doubles as the reading progress: its eight days turn cobalt one
 * by one as the reader passes each story chapter, so the shape never changes.
 * Story beat: none, shared chrome. Props: `onAsk` focuses whichever question box is live;
 * `onSample` plays the recorded answer (null once a conversation exists); `busy` disables it.
 */
import { useEffect, useRef, useState } from 'react'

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

interface Props {
  onAsk: () => void
  onSample: (() => void) | null
  busy: boolean
}

export function SiteNav({ onAsk, onSample, busy }: Props) {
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

  function run(action: () => void) {
    setMenuOpen(false)
    action()
  }

  return (
    <div className={`site-nav${scrolled ? ' is-scrolled' : ''}${menuOpen ? ' is-open' : ''}`}>
      <div className="site-nav-shell">
        <nav className="site-nav-bar" aria-label="Main">
          <a href="#top" className="brand" aria-label={`Niyam, back to top. Chapter ${chapter} of ${CHAPTER_COUNT}`}>
            <Mark size={24} progress={chapter} />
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
            {onSample && (
              <button type="button" className="nav-quiet" disabled={busy} onClick={() => run(onSample)}>
                <Icon name="play" />
                Watch a demo
              </button>
            )}
            <button type="button" className="btn btn-primary nav-cta" onClick={() => run(onAsk)}>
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

        <div id="site-nav-menu" className="site-nav-menu" hidden={!menuOpen}>
          <ul>
            {LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} onClick={() => setMenuOpen(false)}>
                  {link.label}
                </a>
              </li>
            ))}
            {onSample && (
              <li>
                <button type="button" disabled={busy} onClick={() => run(onSample)}>
                  Watch a recorded answer
                </button>
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  )
}
