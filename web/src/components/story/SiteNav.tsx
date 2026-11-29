/**
 * SiteNav: the floating pill top bar ("the dock"). A rounded 56px bar that sits a few pixels below
 * the top of the window with a gap from the page edges and a soft shadow that deepens once the page
 * scrolls. Left: the brand lockup, the day grid mark in a round sky tile plus the wordmark; the
 * mark doubles as reading progress, its eight days turning cobalt one by one as chapters pass.
 * Center: four in-page links with a quick sliding indicator under the section in view. Right: a
 * GitHub button and the primary "Check my deadlines" pill, one click away at every scroll depth.
 * Below 1024px the links move into an animated drop down menu (focus moves in, Escape and the
 * scrim close it, tabbing out closes it); on phones the GitHub button moves into that menu too.
 * Story beat: none, shared chrome.
 * Props: `onAsk` focuses whichever question box is live; `onSample` plays the recorded answer
 * (null once a conversation exists; offered in the menu); `busy` disables it while an answer runs.
 * Data: reads the page's `header.hero, section.beat` elements for chapter progress and the
 * elements with ids how, proof, tools and faq for the current link.
 */
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type CSSProperties, type FocusEvent, type RefObject } from 'react'

import { Icon, Mark, Wordmark } from '../Icon'
import { CHAPTER_COUNT } from './Chapter'

const LINKS = [
  { id: 'how', label: 'How it works' },
  { id: 'proof', label: 'See an answer' },
  { id: 'tools', label: 'Tools' },
  { id: 'faq', label: 'Questions' },
] as const

const LINK_IDS: readonly string[] = LINKS.map((link) => link.id)

const REPO_URL = 'https://github.com/Algo-Ankit/Niyam'

// Matches the CSS breakpoint where the centered links give way to the menu button.
const WIDE_NAV = '(min-width: 1024px)'

// The reading line: a thin band 40% down the viewport. Whatever crosses it is "current".
const READING_LINE = '-40% 0px -59% 0px'

const INDICATOR = { type: 'tween', ease: [0.2, 0.8, 0.2, 1], duration: 0.2 } as const

/**
 * The chapter crossing the reading line; the hero counts as chapter 1. An IntersectionObserver on
 * that line does the work, so nothing is measured while scrolling.
 */
function useCurrentChapter(): number {
  const [chapter, setChapter] = useState(1)
  useEffect(() => {
    let marks: HTMLElement[] = []
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setChapter(Math.min(CHAPTER_COUNT, marks.indexOf(entry.target as HTMLElement) + 1))
        }
      },
      { rootMargin: READING_LINE },
    )
    // The story beats arrive in a lazily loaded chunk after first paint, so the list of chapters is
    // re-read whenever sections are added to the page.
    const track = () => {
      const next = [...document.querySelectorAll<HTMLElement>('header.hero, section.beat')]
      if (next.length === marks.length) return
      observer.disconnect()
      marks = next
      marks.forEach((el) => observer.observe(el))
    }
    track()
    const main = document.querySelector('main')
    const mutations = new MutationObserver(track)
    if (main) mutations.observe(main, { childList: true })
    return () => {
      mutations.disconnect()
      observer.disconnect()
    }
  }, [])
  return chapter
}

/**
 * The id of the linked section crossing the reading line, or null between linked sections. It
 * watches the link targets themselves, so a section can sit anywhere in the page. `rescan` changes
 * as the reader moves (the chapter number), which picks up any target that mounted late.
 */
function useCurrentSection(ids: readonly string[], rescan: number): string | null {
  const [current, setCurrent] = useState<string | null>(null)
  const watch = useRef<{ observer: IntersectionObserver; seen: Set<Element> } | null>(null)

  useEffect(() => {
    const inside = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) inside.add(entry.target.id)
          else inside.delete(entry.target.id)
        }
        setCurrent(ids.find((id) => inside.has(id)) ?? null)
      },
      { rootMargin: READING_LINE },
    )
    watch.current = { observer, seen: new Set() }
    return () => {
      observer.disconnect()
      watch.current = null
    }
  }, [ids])

  useEffect(() => {
    const active = watch.current
    if (!active) return
    for (const id of ids) {
      const el = document.getElementById(id)
      if (el && !active.seen.has(el)) {
        active.seen.add(el)
        active.observer.observe(el)
      }
    }
  }, [ids, rescan])

  return current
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
  const section = useCurrentSection(LINK_IDS, chapter)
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
              <span className="brand-tile">
                <Mark size={24} progress={chapter} />
              </span>
              <span className="brand-word">
                <Wordmark height={20} />
              </span>
            </a>

            <ul className="site-nav-links">
              {LINKS.map((link) => {
                const current = section === link.id
                return (
                  <li key={link.id}>
                    <a href={`#${link.id}`} className={current ? 'is-current' : undefined} aria-current={current ? 'location' : undefined}>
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
              {LINKS.map((link, n) => {
                const current = section === link.id
                return (
                  <li key={link.id} style={{ '--n': n } as CSSProperties}>
                    <a
                      href={`#${link.id}`}
                      className={current ? 'is-current' : undefined}
                      aria-current={current ? 'location' : undefined}
                      onClick={() => setMenuOpen(false)}
                    >
                      <span>{link.label}</span>
                      <span className="site-nav-menu-go" aria-hidden="true">
                        <Icon name="chevron" />
                      </span>
                    </a>
                  </li>
                )
              })}
              <li className="site-nav-menu-rule" aria-hidden="true" style={{ '--n': LINKS.length } as CSSProperties} />
              {onSample && (
                <li style={{ '--n': LINKS.length + 1 } as CSSProperties}>
                  <button type="button" disabled={busy} onClick={() => run(onSample)}>
                    <span>Watch a recorded answer</span>
                    <span className="site-nav-menu-icon" aria-hidden="true">
                      <Icon name="play" />
                    </span>
                  </button>
                </li>
              )}
              <li style={{ '--n': LINKS.length + 2 } as CSSProperties}>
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
