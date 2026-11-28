/**
 * RememberDates: the "Remember my dates on this device" switch on the guided passport card in
 * AskForm, with a "Forget" text button while dates are saved and a one line privacy note.
 * Props:
 * - profile: the result of useSavedProfile(), called by the parent so it can pre-fill the card.
 * - disabled: optional; true while the card is busy or scanned.
 * The switch is a button with role="switch", named by its visible label. "Forget" deletes the
 * saved dates, turns the switch off and moves focus back to the switch; screen readers hear one
 * short status line for it.
 */
import { useRef, useState } from 'react'

import type { SavedProfile } from './useSavedProfile'
import './profile.css'

interface Props {
  profile: SavedProfile
  disabled?: boolean
}

export function RememberDates({ profile, disabled = false }: Props) {
  const { enabled, setEnabled, forget, available, hasSaved } = profile
  const switchRef = useRef<HTMLButtonElement>(null)
  // The "Removed" line only answers the Forget press; switching on again (here or in another tab)
  // returns to the usual note.
  const [forgotPressed, setForgotPressed] = useState(false)
  const forgotten = forgotPressed && !enabled

  function onForget() {
    forget()
    setForgotPressed(true)
    switchRef.current?.focus()
  }

  const note = !available
    ? 'This browser does not allow saving.'
    : forgotten
      ? 'Removed from this browser.'
      : enabled
        ? 'Saved only in this browser.'
        : 'When on, dates are saved only in this browser.'

  return (
    <div className="prof" data-on={enabled ? 'true' : 'false'}>
      <div className="prof-row">
        <button
          ref={switchRef}
          id="prof-switch"
          type="button"
          role="switch"
          className="prof-switch"
          aria-checked={enabled}
          aria-describedby="prof-note"
          disabled={disabled || !available}
          onClick={() => {
            setForgotPressed(false)
            setEnabled(!enabled)
          }}
        >
          <span className="prof-thumb" aria-hidden="true" />
        </button>
        <label htmlFor="prof-switch" className="prof-label">
          Remember my dates on this device
        </label>
        {hasSaved && (
          <button type="button" className="prof-forget" disabled={disabled} onClick={onForget}>
            Forget
          </button>
        )}
      </div>
      <p id="prof-note" className="prof-note">
        {note}
      </p>
      <p className="sr-only" aria-live="polite">
        {forgotten ? 'Saved dates removed from this browser.' : ''}
      </p>
    </div>
  )
}
