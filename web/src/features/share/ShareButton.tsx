/**
 * ShareButton: "Share with your DSO" in an answer's actions row, beside Download PDF.
 *
 * Props: `reply` (the answer being shared) and `asOf` (YYYY-MM-DD, the date it was computed for).
 * Click builds a link whose hash carries only the question message (facts worded with factLabel,
 * then reply.question) and asOf, copies it, and shows "Link copied" for 2 seconds with a short
 * note that the dates travel in the link itself. If the clipboard is unavailable the link appears
 * in a selected read only field so it can be copied by hand. Renders nothing for replies that are
 * not deadline questions (greetings, unrelated) or that cannot be encoded.
 */

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Icon } from '../../components/Icon'
import type { Reply } from '../../lib/types'
import { copyText } from './clipboard'
import { buildShareUrl, composeShareMessage } from './codec'
import './share.css'

interface Props {
  reply: Reply
  asOf: string
  className?: string
}

type State = { kind: 'idle' } | { kind: 'copied' } | { kind: 'manual'; url: string }

const COPIED_MS = 2000

export function ShareButton({ reply, asOf, className }: Props) {
  const message = useMemo(() => composeShareMessage(reply), [reply])
  const [state, setState] = useState<State>({ kind: 'idle' })
  const timer = useRef<number | null>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const noteId = useId()
  const fieldId = useId()

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  /** Closes the manual fallback and returns keyboard focus to the share button. */
  function closeManual() {
    setState({ kind: 'idle' })
    button.current?.focus({ preventScroll: true })
  }

  // The manual fallback stays open until Escape, its close button or a click outside it.
  useEffect(() => {
    if (state.kind !== 'manual') return
    field.current?.select()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeManual()
    }
    const onPointer = (event: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(event.target as Node)) setState({ kind: 'idle' })
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [state.kind])

  if (message === null) return null

  async function share() {
    if (message === null) return
    const url = buildShareUrl({ message, asOf })
    if (timer.current !== null) window.clearTimeout(timer.current)
    const copied = await copyText(url)
    if (!copied) {
      setState({ kind: 'manual', url })
      return
    }
    setState({ kind: 'copied' })
    timer.current = window.setTimeout(() => setState({ kind: 'idle' }), COPIED_MS)
  }

  const copied = state.kind === 'copied'

  return (
    <div ref={wrap} className={`share${className ? ` ${className}` : ''}`}>
      <button
        ref={button}
        type="button"
        className={`btn btn-secondary btn-small share-btn${copied ? ' is-copied' : ''}`}
        onClick={() => void share()}
        aria-describedby={noteId}
        aria-label={copied ? 'Link copied' : 'Share with your DSO'}
      >
        <span className="share-btn-face" aria-hidden="true">
          <span className="share-btn-state share-btn-idle">
            <LinkIcon />
            Share<span className="share-btn-long"> with your DSO</span>
          </span>
          <span className="share-btn-state share-btn-done">
            <Icon name="check" />
            Link copied
          </span>
        </span>
      </button>

      <p id={noteId} className="sr-only">
        Copies a link with your dates and question. The dates travel in the link itself.
      </p>

      <p className="sr-only" role="status" aria-live="polite">
        {copied ? 'Link copied' : ''}
      </p>

      <div className={`share-pop${copied ? ' is-open' : ''}`} aria-hidden="true">
        Only your dates and question are in the link.
      </div>

      {state.kind === 'manual' && (
        <div className="share-pop share-manual is-open" role="dialog" aria-label="Copy this link">
          <label className="label" htmlFor={fieldId}>
            Copy this link
          </label>
          <div className="share-manual-row">
            <input
              ref={field}
              id={fieldId}
              className="input mono share-manual-input"
              readOnly
              value={state.url}
              onFocus={(event) => event.currentTarget.select()}
            />
            <button
              type="button"
              className="btn btn-ghost btn-small share-manual-close"
              onClick={closeManual}
              aria-label="Close"
            >
              <Icon name="cross" />
            </button>
          </div>
          <p className="share-manual-note">Your dates travel in the link itself.</p>
        </div>
      )}
    </div>
  )
}

/** Two linked rounded links on the 16 unit icon grid, drawn like the shared Icon set. */
function LinkIcon() {
  return (
    <svg className="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path
        d="M6.6 9.4l2.8-2.8M7.1 4.6l1.1-1.1a2.6 2.6 0 013.7 3.7l-1.1 1.1M8.9 11.4l-1.1 1.1a2.6 2.6 0 01-3.7-3.7l1.1-1.1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
