/**
 * AddToCalendar: the "Add to calendar" action in an answer's actions row, next to "Download PDF"
 * in Results (live and recorded answers). One click saves niyam-deadlines.ics with an all-day
 * event for every dated deadline in the answer, each with reminders 7 days and 1 day before.
 * The file is built in the browser from the answer already on screen; nothing is sent anywhere.
 * Props: `reply` (the Reply shown), `asOf` (the answer's YYYY-MM-DD date, used as DTSTAMP).
 * States: ready, saved (a short "Saved" confirmation plus a polite live message), and disabled
 * with a visible reason when the answer has no dated deadlines.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react'

import { Icon } from '../../components/Icon'
import type { Reply } from '../../lib/types'
import { ICS_FILENAME, buildIcs, calendarEvents } from './ics'
import './calendar.css'

const SAVED_MS = 2400

export function AddToCalendar({ reply, asOf }: { reply: Reply; asOf: string }) {
  const count = useMemo(() => calendarEvents(reply, asOf).length, [reply, asOf])
  const [saved, setSaved] = useState(false)
  const [message, setMessage] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const reasonId = useId()

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const save = () => {
    const blob = new Blob([buildIcs(reply, asOf)], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = ICS_FILENAME
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)

    const dates = count === 1 ? '1 date' : `${count} dates`
    setMessage(`Saved ${ICS_FILENAME} with ${dates}. Open it to add them to your calendar.`)
    setSaved(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setSaved(false), SAVED_MS)
  }

  if (count === 0) {
    return (
      <span className="cal">
        <button type="button" className="btn btn-secondary btn-small" disabled aria-describedby={reasonId}>
          <Icon name="calendar" />
          Add to calendar
        </button>
        <span id={reasonId} className="cal-reason">
          No dates to add
        </span>
      </span>
    )
  }

  return (
    <span className="cal">
      <button
        type="button"
        className="btn btn-secondary btn-small cal-btn"
        data-saved={saved || undefined}
        onClick={save}
        title={`Saves ${ICS_FILENAME}: ${count === 1 ? '1 date' : `${count} dates`}, reminders 7 days and 1 day before`}
      >
        <span className="cal-icon" aria-hidden="true">
          <Icon name="calendar" className="icon cal-icon-idle" />
          <Icon name="check" className="icon cal-icon-done" />
        </span>
        <span className="cal-label">
          <span className="cal-label-idle">
            <span className="act-long">Add to calendar</span>
            <span className="act-short">Calendar</span>
          </span>
          <span className="cal-label-done" aria-hidden="true">
            Saved
          </span>
        </span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {message}
      </span>
    </span>
  )
}
