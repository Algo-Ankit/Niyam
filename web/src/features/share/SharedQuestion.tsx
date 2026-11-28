/**
 * SharedQuestion: a small banner at the top of the hero, shown only when the page was opened
 * from a "Share with your DSO" link (#share=... in the hash).
 *
 * Props: `onAsk(message)`, the app's existing question path; `busy` (optional) disables the
 * primary action while another question runs.
 * It shows the shared message and the date it was shared for. Nothing is sent on load: the
 * primary "Check these deadlines" calls onAsk(message) only when clicked, so no request or quota
 * is spent until the visitor chooses. "Dismiss" clears the hash. Both actions remove the hash
 * from the address bar so a reload does not show the banner again. A later hash change (pasting
 * another share link into the same tab) is picked up.
 */

import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useState } from 'react'
import { formatDate, localToday } from '../../lib/format'
import { clearShare, readShare, type SharedPayload } from './codec'
import './share.css'

interface Props {
  onAsk: (message: string) => void
  busy?: boolean
}

/** Messages longer than this start collapsed behind "Show all". */
const COLLAPSE_AT = 220

export function SharedQuestion({ onAsk, busy = false }: Props) {
  const [shared, setShared] = useState<SharedPayload | null>(readShare)
  const [expanded, setExpanded] = useState(false)
  const titleId = useId()
  const textId = useId()

  useEffect(() => {
    const onHash = () => {
      setShared(readShare())
      setExpanded(false)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  function dismiss() {
    clearShare()
    setShared(null)
    // Hand focus to the question box so keyboard users are not dropped at the top of the page.
    document.getElementById('message')?.focus({ preventScroll: true })
  }

  function check() {
    if (!shared || busy) return
    const { message } = shared
    clearShare()
    setShared(null)
    onAsk(message)
  }

  const long = shared !== null && shared.message.length > COLLAPSE_AT
  const sameDay = shared !== null && shared.asOf === localToday()

  return (
    <AnimatePresence initial={false}>
      {shared && (
        <motion.section
          key={shared.message}
          className="shared"
          aria-labelledby={titleId}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6, transition: { duration: 0.16 } }}
          transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="shared-head">
            <h2 id={titleId} className="label shared-title">
              <span className="shared-square" aria-hidden="true" />
              Shared question
            </h2>
            <span className="label shared-date">
              {sameDay ? 'Shared today' : `Shared ${formatDate(shared.asOf)}`}
            </span>
          </div>

          <blockquote className="shared-quote">
            <p id={textId} className={`shared-text${long && !expanded ? ' is-clamped' : ''}`}>
              {shared.message}
            </p>
            {long && (
              <button
                type="button"
                className="shared-more"
                aria-expanded={expanded}
                aria-controls={textId}
                onClick={() => setExpanded((open) => !open)}
              >
                {expanded ? 'Show less' : 'Show all'}
              </button>
            )}
          </blockquote>

          <div className="shared-actions">
            <button type="button" className="btn btn-primary btn-small" onClick={check} disabled={busy}>
              Check these deadlines
            </button>
            <button type="button" className="btn btn-ghost btn-small" onClick={dismiss}>
              Dismiss
            </button>
          </div>

          <p className="shared-note">
            The dates travel in the link itself. Nothing is checked until you click
            {sameDay ? '.' : ', and deadlines are worked out as of today.'}
          </p>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
