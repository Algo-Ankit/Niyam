/*
 * Checklist: one preparation list drawn as a Niyam work record card (guilloche paper, mono band,
 * day square progress, a READY stamp once every item is ticked, a machine readable style strip).
 * Appears inside ChecklistTabs, under an answer and in the toolkit tab.
 * Props: `list`, one entry of CHECKLISTS from data.ts. Tick state comes from store.ts.
 */

import { useId } from 'react'
import { Icon, Mark } from '../../components/Icon'
import { formatDate } from '../../lib/format'
import { SOURCES_CHECKED, type Checklist as ChecklistData } from './data'
import { clearTicks, setTick, useTicks } from './store'

const MRZ_WIDTH = 44

function mrzLine(code: string, done: number, total: number): string {
  const line = `NIYAM<<CHECKLIST<<${code}<<${done}<OF<${total}`
  return line.length >= MRZ_WIDTH ? line.slice(0, MRZ_WIDTH) : line + '<'.repeat(MRZ_WIDTH - line.length)
}

export function Checklist({ list }: { list: ChecklistData }) {
  const ticks = useTicks()
  const uid = useId()
  const total = list.items.length
  const done = list.items.filter((item) => ticks.has(item.id)).length
  const complete = done === total
  const titleId = `${uid}-title`

  return (
    <section className="ckl-card" aria-labelledby={titleId} data-complete={complete || undefined}>
      <div className="ckl-band">
        <span className="ckl-code">
          <Mark size={14} />
          Niyam / Checklist
        </span>
        <span className="ckl-band-title">F-1 / {list.tab}</span>
      </div>

      <header className="ckl-head">
        <h3 id={titleId} className="ckl-title">
          {list.title}
        </h3>
        <div className="ckl-progress">
          <span className="ckl-days" aria-hidden="true">
            {list.items.map((item) => (
              <i key={item.id} className={ticks.has(item.id) ? 'is-on' : undefined} />
            ))}
          </span>
          <span className="ckl-count">
            {complete ? 'All done' : `${done} of ${total} done`}
          </span>
        </div>
        {complete && (
          <span className="ckl-stamp" aria-hidden="true">
            Ready
          </span>
        )}
      </header>

      <ul className="ckl-items">
        {list.items.map((item) => {
          const inputId = `${uid}-${item.id}`
          const on = ticks.has(item.id)
          return (
            <li key={item.id} className="ckl-item" data-done={on || undefined}>
              <input
                id={inputId}
                type="checkbox"
                className="ckl-box"
                checked={on}
                onChange={(event) => setTick(item.id, event.target.checked)}
              />
              <label htmlFor={inputId} className="ckl-label">
                <span className="ckl-text">{item.text}</span>
                {item.scope && <span className="ckl-scope">{item.scope}</span>}
                {item.hint && <span className="ckl-hint">{item.hint}</span>}
              </label>
              <a className="ckl-src" href={item.source.href} target="_blank" rel="noopener noreferrer">
                <span aria-hidden="true">{item.source.site}</span>
                <span className="sr-only">Source: {item.source.title} (opens in a new tab)</span>
                <Icon name="external" />
              </a>
            </li>
          )
        })}
      </ul>

      <div className="ckl-foot">
        <p className="ckl-note">Saved on this device only.</p>
        {done > 0 && (
          <button
            type="button"
            className="btn btn-ghost btn-small ckl-clear"
            onClick={() => clearTicks(list.items.map((item) => item.id))}
          >
            Clear ticks
          </button>
        )}
      </div>

      <div className="ckl-mrz" aria-hidden="true">
        {mrzLine(list.code, done, total)}
      </div>
      <p className="ckl-fine">
        Niyam work record. Not an official document. Sources checked {formatDate(SOURCES_CHECKED)}.
      </p>
    </section>
  )
}
