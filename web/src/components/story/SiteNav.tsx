/**
 * SiteNav: the 56px top bar. The brand lockup on the left, three in-page links centered on the
 * page with a quick indicator under the current section, and on the right a GitHub button (icon
 * only on phones) and the primary "Check my deadlines" pill, one click away at every scroll depth.
 * The bar is transparent over the hero and takes a white ground and hairline once scrolled. The
 * logo doubles as reading progress: its eight days turn cobalt one by one as chapters pass.
 * Story beat: none, shared chrome. Props: `onAsk` focuses whichever question box is live;
 * `onSample` plays the recorded answer (null once a conversation exists; offered in the phone
 * menu); `busy` disables it while an answer runs.
 */
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type CSSProperties, type FocusEvent, type RefObject } from 'react'

import { Icon, Mark, Wordmark } from '../Icon'
import { CHAPTER_COUNT } from './Chapter'

const LINKS = [
  { href: '#how', label: 'How it works', chapter: 4 },
  { href: '#proof', label: 'See an answer', chapter: 6 },
  { href: '#faq', label: 'Questions', chapter: 7 },
]

const REPO_URL = 'https://github.com/Algo-Ankit/Niyam'

// Matches the CSS breakpoint where the centered links give way to the menu button.
const WIDE_NAV = '(min-width: 1024px)'

const INDICATOR = { type: 'tween', ease: [0.2, 0.8, 0.2, 1], duration: 0.2 } as const

/**
 * The chapter crossing a line 40% down the viewport; the hero counts as chapter 1. An
 * IntersectionObserver on that line does the work, so nothing is measured while scrolling.
 */
function useCurrentChapter(): number {
  const [chapter, setChapter] = useState(1)
  useEffect(() => {
    const marks = [...document.querySelectorAll<HTMLElement>('header.hero, section.beat')]
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setChapter(Math.min(CHAPTER_COUNT, marks.indexOf(entry.target as HTMLElement) + 1))
        }
      },
      { rootMargin: '-40% 0px -59% 0px' },
    )
    marks.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])
  return chapter
}

/**
 * True once the page has scrolled past a small sentinel at the very top. An observer replaces a
 * scroll listener, so the bar does no work at all while the reader scrolls.
 */
function useScrolled(sentinel: RefObject<HTMLDivElement | null>): boolean {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const node = sentinel.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => setScrolled(!(entry?.isIntersecting ?? true)))
    observer.observe(node)
    return () => observer.disconnect()
  }, [sentinel])
  return scrolled
}

interface Props {
  onAsk: () => void
  onSample: (() => void) | null
  busy: boolean
}

export function SiteNav({ onAsk, onSample, busy }: Props) {
  const chapter = useCurrentChapter()
  const sentinel = useRef<HTMLDivElement>(null)
  const scrolled = useScrolled(sentinel)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuButton.current?.focus()
      }
    }
    // The menu only exists below the wide breakpoint; widening the window closes it.
    const wide = window.matchMedia(WIDE_NAV)
    const onWide = () => {
      if (wide.matches) setMenuOpen(false)
    }
    // Focus moves into the menu on the next frame, once it is visible and focusable again.
    const frame = requestAnimationFrame(() => menu.current?.querySelector<HTMLElement>('a, button:not(:disabled)')?.focus())
    window.addEventListener('keydown', onKey)
    wide.addEventListener('change', onWide)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', onKey)
      wide.removeEventListener('change', onWide)
    }
  }, [menuOpen])

  function run(action: () => void) {
    setMenuOpen(false)
    action()
  }

  // Tabbing out of the open menu closes it, so it never hangs over content the reader moved to.
  function onShellBlur(event: FocusEvent<HTMLDivElement>) {
    if (menuOpen && !event.currentTarget.contains(event.relatedTarget as Node | null)) setMenuOpen(false)
  }

  return (
    <>
      <div ref={sentinel} className="site-nav-sentinel" aria-hidden="true" />
      <div className={`site-nav${scrolled ? ' is-scrolled' : ''}${menuOpen ? ' is-open' : ''}`}>
        <div className="site-nav-scrim" aria-hidden="true" onClick={() => setMenuOpen(false)} />
        <div className="site-nav-shell" onBlur={onShellBlur}>
          <nav className="site-nav-bar" aria-label="Main">
            <a href="#top" className="brand site-nav-brand" aria-label={`Niyam, back to top. Chapter ${chapter} of ${CHAPTER_COUNT}`}>
              <Mark size={24} progress={chapter} />
              <span className="brand-word">
                <Wordmark height={20} />
              </span>
            </a>

            <ul className="site-nav-links">
              {LINKS.map((link) => {
                const current = chapter === link.chapter
                return (
                  <li key={link.href}>
                    <a href={link.href} className={current ? 'is-current' : undefined} aria-current={current ? 'location' : undefined}>
                      <AnimatePresence initial={false}>
                        {current && (
                          <motion.span
                            layoutId="site-nav-current"
                            className="site-nav-indicator"
                            style={{ borderRadius: 999 }}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={INDICATOR}
                            aria-hidden="true"
                          />
                        )}
                      </AnimatePresence>
                      {link.label}
                    </a>
                  </li>
                )
              })}
            </ul>

            <div className="site-nav-end">
              <a className="nav-gh" href={REPO_URL} target="_blank" rel="noopener noreferrer">
                <Icon name="github" />
                <span className="nav-gh-label">GitHub</span>
                <span className="sr-only">(Niyam source code, opens in a new tab)</span>
              </a>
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

          <div ref={menu} id="site-nav-menu" className="site-nav-menu" inert={!menuOpen}>
            <ul>
              {LINKS.map((link, n) => (
                <li key={link.href} style={{ '--n': n } as CSSProperties}>
                  <a
                    href={link.href}
                    className={chapter === link.chapter ? 'is-current' : undefined}
                    aria-current={chapter === link.chapter ? 'location' : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    <span>{link.label}</span>
                    <span className="mono site-nav-menu-count" aria-hidden="true">
                      {String(link.chapter).padStart(2, '0')}
                    </span>
                  </a>
                </li>
              ))}
              {onSample && (
                <li style={{ '--n': LINKS.length } as CSSProperties}>
                  <button type="button" disabled={busy} onClick={() => run(onSample)}>
                    <span>Watch a recorded answer</span>
                    <span className="site-nav-menu-icon" aria-hidden="true">
                      <Icon name="play" />
                    </span>
                  </button>
                </li>
              )}
              <li style={{ '--n': LINKS.length + 1 } as CSSProperties}>
                <a href={REPO_URL} target="_blank" rel="noopener noreferrer" onClick={() => setMenuOpen(false)}>
                  <span>Source code on GitHub</span>
                  <span className="site-nav-menu-icon is-plain" aria-hidden="true">
                    <Icon name="github" />
                  </span>
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </>
  )
}
