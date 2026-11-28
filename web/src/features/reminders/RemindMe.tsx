/**
 * RemindMe: a small "Remind me" chip on a rule card that opens a three item menu to put that one
 * deadline in a calendar: Google Calendar, Outlook (both open in a new tab), or a downloaded .ics
 * file with alerts 7 days and 1 day before. No backend, no network calls from this component.
 * Where: on each rule card (FindingCard in Results) whose finding has a future closing date.
 * Props: `finding` (any Finding; renders nothing unless canRemind(finding, asOf)) and `asOf`
 * (YYYY-MM-DD, the answer's date). Keyboard: Enter or Space opens and focuses the first item,
 * Up and Down move, Home and End jump, Escape closes and returns focus, Tab closes.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'

import { Icon } from '../../components/Icon'
import { formatDate } from '../../lib/format'
import type { Finding } from '../../lib/types'
import { buildEvent, canRemind, downloadIcs, googleCalendarUrl, outlookCalendarUrl } from './reminder'
import './reminders.css'

interface Props {
  finding: Finding
  asOf: string
}

const SAVED_MS = 2400

export function RemindMe({ finding, asOf }: Props) {
  if (!canRemind(finding, asOf)) return null
  return <RemindMenu finding={{ ...finding, closes: finding.closes }} asOf={asOf} />
}

function RemindMenu({ finding, asOf }: { finding: Finding & { closes: string }; asOf: string }) {
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState(false)
  const [side, setSide] = useState<{ up: boolean; end: boolean }>({ up: false, end: false })
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const ids = useId()
  const menuId = `${ids}-menu`
  const headId = `${ids}-head`

  const event = buildEvent(finding, asOf)

  const items = () => Array.from(pop.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])

  function close(returnFocus: boolean) {
    setOpen(false)
    if (returnFocus) trigger.current?.focus()
  }

  // Place the menu before it paints: open upward or align to the right edge when it would not fit.
  useLayoutEffect(() => {
    if (!open || !trigger.current || !pop.current) return
    const t = trigger.current.getBoundingClientRect()
    const { offsetHeight: h, offsetWidth: w } = pop.current
    const up = t.bottom + h + 12 > window.innerHeight && t.top - h - 12 > 0
    const end = t.left + w + 12 > document.documentElement.clientWidth
    setSide({ up, end })
    items()[0]?.focus()
  }, [open])

  // A press outside closes the menu without moving focus.
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  useEffect(() => {
    if (!saved) return
    const timer = window.setTimeout(() => setSaved(false), SAVED_MS)
    return () => window.clearTimeout(timer)
  }, [saved])

  function onTriggerKey(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setOpen(true)
    }
  }

  function onMenuKey(e: KeyboardEvent<HTMLDivElement>) {
    const list = items()
    const at = list.indexOf(document.activeElement as HTMLElement)
    const move = (to: number) => list[(to + list.length) % list.length]?.focus()
    switch (e.key) {
      case 'Escape':
        e.preventDefault()
        close(true)
        break
      case 'ArrowDown':
        e.preventDefault()
        move(at + 1)
        break
      case 'ArrowUp':
        e.preventDefault()
        move(at - 1)
        break
      case 'Home':
        e.preventDefault()
        move(0)
        break
      case 'End':
        e.preventDefault()
        move(list.length - 1)
        break
      case 'Tab':
        close(false)
        break
    }
  }

  function onDownload() {
    downloadIcs(event)
    close(true)
    setSaved(true)
  }

  return (
    <div ref={root} className={`remind${open ? ' is-open' : ''}`}>
      <button
        ref={trigger}
        type="button"
        className="chip remind-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onTriggerKey}
      >
        <Icon name={saved ? 'check' : 'clock'} />
        <span>{saved ? 'Saved' : 'Remind me'}</span>
        <Icon name="chevron" className="icon remind-chevron" />
      </button>
      <span className="sr-only" aria-live="polite">
        {saved ? 'Reminder file downloaded' : ''}
      </span>

      {open && (
        <div
          ref={pop}
          className="remind-pop"
          data-up={side.up || undefined}
          data-end={side.end || undefined}
          onKeyDown={onMenuKey}
        >
          <p id={headId} className="remind-head">
            <span className="label">Last day</span>
            <span className="remind-date mono">{formatDate(event.date)}</span>
          </p>
          <div id={menuId} role="menu" aria-labelledby={headId} className="remind-list">
            <a
              role="menuitem"
              tabIndex={-1}
              className="remind-item"
              href={googleCalendarUrl(event)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => close(true)}
            >
              <Icon name="calendar" />
              <span className="remind-text">Google Calendar</span>
              <Icon name="external" className="icon remind-after" />
            </a>
            <a
              role="menuitem"
              tabIndex={-1}
              className="remind-item"
              href={outlookCalendarUrl(event)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => close(true)}
            >
              <Icon name="calendar" />
              <span className="remind-text">Outlook</span>
              <Icon name="external" className="icon remind-after" />
            </a>
            <button role="menuitem" tabIndex={-1} type="button" className="remind-item" onClick={onDownload}>
              <Icon name="download" />
              <span className="remind-text">
                Download .ics
                <span className="remind-sub">Apple Calendar and others. Alerts 7 days and 1 day before.</span>
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
