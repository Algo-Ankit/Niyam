/*
 * The two public views of the checklists feature.
 * - ChecklistsForAnswer: "What to prepare" under an answer. Props: `findings` (the reply's
 *   Finding[]); picks lists from the rule names and renders nothing when none apply.
 * - ChecklistsPanel: the Student toolkit tab "Checklists" with all four lists. No props.
 * Both share ChecklistTabs: a segmented tab row (arrow keys move between tabs) over one Checklist
 * card, with a quiet ticked count on each tab. Tick state is shared through store.ts.
 */

import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import type { Finding } from '../../lib/types'
import { Checklist } from './Checklist'
import { CHECKLISTS, CHECKLIST_BY_ID, listsForFindings, type ChecklistId } from './data'
import { useTicks } from './store'
import './checklists.css'

function ChecklistTabs({ ids, label }: { ids: readonly ChecklistId[]; label: string }) {
  const ticks = useTicks()
  const uid = useId()
  const [picked, setPicked] = useState<ChecklistId | null>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const active = picked && ids.includes(picked) ? picked : ids[0]
  if (!active) return null
  const list = CHECKLIST_BY_ID[active]

  if (ids.length === 1) {
    return (
      <div className="ckl-stage">
        <Checklist list={list} />
      </div>
    )
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = ids.indexOf(active as ChecklistId)
    let next = -1
    if (event.key === 'ArrowRight') next = (index + 1) % ids.length
    else if (event.key === 'ArrowLeft') next = (index - 1 + ids.length) % ids.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = ids.length - 1
    if (next < 0) return
    event.preventDefault()
    const id = ids[next]
    if (!id) return
    setPicked(id)
    tabRefs.current[next]?.focus()
  }

  return (
    <div className="ckl-tabs-wrap">
      <div className="ckl-tabs" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        {ids.map((id, index) => {
          const tab = CHECKLIST_BY_ID[id]
          const selected = id === active
          const done = tab.items.filter((item) => ticks.has(item.id)).length
          return (
            <button
              key={id}
              ref={(node) => {
                tabRefs.current[index] = node
              }}
              type="button"
              role="tab"
              id={`${uid}-tab-${id}`}
              aria-selected={selected}
              aria-controls={`${uid}-panel`}
              tabIndex={selected ? 0 : -1}
              className={selected ? 'ckl-tab is-active' : 'ckl-tab'}
              onClick={() => setPicked(id)}
            >
              <span>{tab.tab}</span>
              {done > 0 && (
                <span className="ckl-tab-count">
                  {done}/{tab.items.length}
                  <span className="sr-only"> done</span>
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div
        id={`${uid}-panel`}
        role="tabpanel"
        aria-labelledby={`${uid}-tab-${active}`}
        className="ckl-stage"
        key={active}
      >
        <Checklist list={list} />
      </div>
    </div>
  )
}

/** "What to prepare" under one answer; nothing when no finding calls for a list. */
export function ChecklistsForAnswer({ findings }: { findings: readonly Finding[] }) {
  const ids = useMemo(() => listsForFindings(findings), [findings])
  const headingId = useId()
  if (ids.length === 0) return null

  return (
    <section className="ckl-answer" aria-labelledby={headingId}>
      <div className="ckl-answer-head">
        <h3 id={headingId}>What to prepare</h3>
        <p className="ckl-lede">Tick as you go. Each line links to its official page.</p>
      </div>
      <ChecklistTabs ids={ids} label="Checklists for this answer" />
    </section>
  )
}

const ALL_IDS = CHECKLISTS.map((list) => list.id)

/** The Student toolkit tab: every list, one at a time. */
export function ChecklistsPanel() {
  const headingId = useId()
  return (
    <section className="ckl-panel" aria-labelledby={headingId}>
      <div className="ckl-hero">
        <div className="ckl-hero-photo" aria-hidden="true" />
        <div className="ckl-hero-text">
          <span className="ckl-hero-badge">F-1 / OPT / STEM</span>
          <h3 id={headingId} className="ckl-hero-title">
            Checklists
          </h3>
          <p className="ckl-lede">Short lists from official pages. Your DSO has the final word.</p>
        </div>
      </div>
      <ChecklistTabs ids={ALL_IDS} label="Checklists" />
    </section>
  )
}
