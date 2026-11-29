/**
 * useSavedProfile: the "Remember my dates on this device" state for the guided passport card.
 * Called once in AskForm's RecordForm; its result is passed to <RememberDates profile={...} />.
 *
 * Returns:
 * - enabled: the switch. It survives reloads because the storage key exists only while it is on.
 * - setEnabled(on): on writes an empty record (the caller's next save fills it); off deletes the key.
 * - values: what was saved (read once on mount, so pre-fill can use it in a useState initializer).
 * - save(values): stores the values while enabled; a no-op while off, and skips identical writes.
 * - forget(): deletes the key and turns the switch off. The card's fields are left as they are.
 * - available: false when the browser blocks localStorage (private mode, blocked site data).
 * - hasSaved: true when a date or a ticked box is stored, which is when "Forget" shows.
 * Other tabs stay in step through the storage event.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { hasSavedDates } from './card'
import {
  PROFILE_KEY,
  parseProfile,
  readProfile,
  removeProfile,
  storageAvailable,
  writeProfile,
  type ProfileValues,
  type StoredProfile,
} from './storage'

export interface SavedProfile {
  enabled: boolean
  setEnabled: (on: boolean) => void
  values: ProfileValues
  save: (values: ProfileValues) => void
  forget: () => void
  available: boolean
  hasSaved: boolean
}

export function useSavedProfile(): SavedProfile {
  const [available] = useState(storageAvailable)
  const [state, setState] = useState<StoredProfile>(readProfile)
  // The last JSON written, so repeated saves of the same fields do not touch storage.
  const lastWritten = useRef<string>(JSON.stringify(state.values))

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== PROFILE_KEY && event.key !== null) return
      const next = event.key === null ? parseProfile(null) : parseProfile(event.newValue)
      lastWritten.current = JSON.stringify(next.values)
      setState(next)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const setEnabled = useCallback(
    (on: boolean) => {
      if (on) {
        if (!available || !writeProfile({})) return
        lastWritten.current = '{}'
        setState({ enabled: true, values: {} })
      } else {
        removeProfile()
        lastWritten.current = '{}'
        setState({ enabled: false, values: {} })
      }
    },
    [available],
  )

  const save = useCallback(
    (values: ProfileValues) => {
      if (!state.enabled) return
      const json = JSON.stringify(values)
      if (json === lastWritten.current) return
      if (!writeProfile(values)) return
      lastWritten.current = json
      setState({ enabled: true, values })
    },
    [state.enabled],
  )

  const forget = useCallback(() => setEnabled(false), [setEnabled])

  const hasSaved = useMemo(() => state.enabled && hasSavedDates(state.values), [state])

  return { enabled: state.enabled, setEnabled, values: state.values, save, forget, available, hasSaved }
}
