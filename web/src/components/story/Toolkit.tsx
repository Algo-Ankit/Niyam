/**
 * Toolkit: story beat 7, "Your student toolkit". Six small tools a student on F-1 OPT reaches for
 * between questions, one per tab, each in the same work record language as the hero card:
 *   Unemployment days  features/tracker     counts days without a qualifying job (90 or 150)
 *   Checklists         features/checklists  what to prepare for OPT, STEM OPT, reporting, cap-gap
 *   STEM degree check  features/stem        DHS STEM list plus NCES CIP 2020, searched in the page
 *   Employer checks    features/h1b, everify  H-1B Employer Data Hub and E-Verify employer search
 *   Case status        features/casestatus  receipt number check, then the USCIS case status page
 *   Rule watch         features/rulewatch   recent Federal Register rules on practical training
 * The tab list follows the WAI-ARIA tabs pattern: one tab stop, Left and Right (and Home, End)
 * move and select, the panel is focusable and labelled by its tab. Only the open panel is
 * mounted, and each panel's code is loaded on first use (hovering or focusing a tab starts the
 * download early), so the page itself stays light. Panels cross fade with opacity and a 6px
 * rise; under reduced motion they swap in place. When the tab row is wider than the screen it
 * scrolls inside itself: its hidden side fades out, and a chosen tab is scrolled into the middle.
 * Props: `onAsk` sends a composed question into the app's ask flow (the tracker's and the STEM
 * check's "Ask" buttons); `busy` disables those buttons while an answer is running.
 */
import { AnimatePresence, motion } from 'motion/react'
import {
  lazy,
  Suspense,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
  type LazyExoticComponent,
} from 'react'

import { BeatHead } from './Chapter'

interface PanelProps {
  onAsk: (message: string) => void
  busy: boolean
}

type Loader = () => Promise<{ default: ComponentType<PanelProps> }>

const load = {
  tracker: () => import('../../features/tracker').then((m) => ({ default: m.UnemploymentTracker })),
  checklists: () => import('../../features/checklists').then((m) => ({ default: () => <m.ChecklistsPanel /> })),
  stem: () =>
    import('../../features/stem').then((m) => {
      m.preloadStemData()
      return { default: m.StemCheck }
    }),
  employer: () =>
    Promise.all([import('../../features/h1b'), import('../../features/everify')]).then(([h1b, everify]) => ({
      default: function EmployerChecks() {
        return (
          <div className="toolkit-stack">
            <h1b.H1bEmployerCard />
            <everify.EVerifyCard />
          </div>
        )
      },
    })),
  casestatus: () => import('../../features/casestatus').then((m) => ({ default: () => <m.CaseStatusCard /> })),
  rulewatch: () => import('../../features/rulewatch').then((m) => ({ default: () => <m.RuleWatchPanel /> })),
} satisfies Record<string, Loader>

type TabId = keyof typeof load

const TABS: { id: TabId; label: string }[] = [
  { id: 'tracker', label: 'Unemployment days' },
  { id: 'checklists', label: 'Checklists' },
  { id: 'stem', label: 'STEM degree check' },
  { id: 'employer', label: 'Employer checks' },
  { id: 'casestatus', label: 'Case status' },
  { id: 'rulewatch', label: 'Rule watch' },
]

// One lazy component per tab, made once; calling the loader early only warms the same import.
const PANELS: Record<TabId, LazyExoticComponent<ComponentType<PanelProps>>> = {
  tracker: lazy(load.tracker),
  checklists: lazy(load.checklists),
  stem: lazy(load.stem),
  employer: lazy(load.employer),
  casestatus: lazy(load.casestatus),
  rulewatch: lazy(load.rulewatch),
}

const EASE = [0.2, 0.8, 0.2, 1] as const

export function Toolkit({ onAsk, busy }: PanelProps) {
  const uid = useId()
  const [active, setActive] = useState<TabId>('tracker')
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({})
  const rowRef = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState({ left: false, right: false })

  // Tracks which side of a scrolling tab row hides tabs, so that side can fade as a hint.
  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    const update = () => {
      const left = row.scrollLeft > 1
      const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 1
      setMore((m) => (m.left === left && m.right === right ? m : { left, right }))
    }
    update()
    row.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      row.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  const tabId = (id: TabId) => `${uid}-tab-${id}`
  const panelId = (id: TabId) => `${uid}-panel-${id}`

  function select(id: TabId, focus: boolean) {
    setActive(id)
    const tab = tabRefs.current[id]
    if (focus) tab?.focus({ preventScroll: true })
    const row = rowRef.current
    if (tab && row && row.scrollWidth > row.clientWidth) {
      const rowBox = row.getBoundingClientRect()
      const tabBox = tab.getBoundingClientRect()
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      row.scrollBy({
        left: tabBox.left - rowBox.left - (rowBox.width - tabBox.width) / 2,
        behavior: smooth ? 'smooth' : 'auto',
      })
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = TABS.findIndex((t) => t.id === active)
    const last = TABS.length - 1
    const next =
      event.key === 'ArrowRight'
        ? index === last
          ? 0
          : index + 1
        : event.key === 'ArrowLeft'
          ? index === 0
            ? last
            : index - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null
    if (next === null) return
    event.preventDefault()
    const tab = TABS[next]
    if (tab) select(tab.id, true)
  }

  const Panel = PANELS[active]

  return (
    <section id="tools" className="beat beat-tools" aria-labelledby="tools-title">
      <div className="wrap">
        <BeatHead
          n={7}
          chapter="Toolkit"
          id="tools-title"
          title="Your student toolkit."
          lede="Quick checks for the weeks between deadlines, each tied to an official source."
        />

        <div className="toolkit">
          <div
            ref={rowRef}
            className={`toolkit-tabs${more.left ? ' more-left' : ''}${more.right ? ' more-right' : ''}`}
            role="tablist"
            aria-label="Student toolkit"
            onKeyDown={onKeyDown}
          >
            {TABS.map((tab) => {
              const selected = tab.id === active
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el
                  }}
                  type="button"
                  role="tab"
                  id={tabId(tab.id)}
                  aria-selected={selected}
                  aria-controls={panelId(tab.id)}
                  tabIndex={selected ? 0 : -1}
                  className={selected ? 'toolkit-tab is-active' : 'toolkit-tab'}
                  onClick={() => select(tab.id, false)}
                  onPointerEnter={() => void load[tab.id]()}
                  onFocus={() => void load[tab.id]()}
                >
                  {selected && (
                    <motion.span
                      layoutId={`${uid}-thumb`}
                      className="toolkit-thumb"
                      aria-hidden="true"
                      transition={{ duration: 0.22, ease: EASE }}
                    />
                  )}
                  <span className="toolkit-tab-label">{tab.label}</span>
                </button>
              )
            })}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active}
              role="tabpanel"
              id={panelId(active)}
              aria-labelledby={tabId(active)}
              tabIndex={0}
              className="toolkit-panel"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.22, ease: EASE } }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
            >
              <Suspense
                fallback={
                  <p className="toolkit-loading">
                    <span className="loader" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    Loading
                  </p>
                }
              >
                <Panel onAsk={onAsk} busy={busy} />
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
