/**
 * storage: the only code that touches localStorage for the saved profile.
 * Used by useSavedProfile; nothing here renders.
 *
 * Data contract: one key, PROFILE_KEY ("niyam.profile.v1"), holding JSON
 * { "v": 1, "values": Record<string, string> }. The key exists only while the student has
 * "Remember my dates on this device" on, so its presence is the switch state across reloads.
 * Every access is wrapped: private windows, blocked site data and full quotas make
 * localStorage throw, and the card must keep working without it.
 */

export const PROFILE_KEY = 'niyam.profile.v1'

/** Plain string fields: ISO dates, "true" or "false", a fiscal year, the topic id. */
export type ProfileValues = Record<string, string>

export interface StoredProfile {
  enabled: boolean
  values: ProfileValues
}

const OFF: StoredProfile = { enabled: false, values: {} }

// Field names and values stay short; anything longer did not come from the card.
const MAX_FIELDS = 32
const MAX_LENGTH = 64

function getStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

/** True when this browser lets the page write to localStorage. */
export function storageAvailable(): boolean {
  const storage = getStorage()
  if (!storage) return false
  const probe = `${PROFILE_KEY}.probe`
  try {
    storage.setItem(probe, '1')
    storage.removeItem(probe)
    return true
  } catch {
    return false
  }
}

/** Keeps only short string to string pairs, so a hand edited or older key cannot break the card. */
export function cleanValues(input: unknown): ProfileValues {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return {}
  const out: ProfileValues = {}
  let count = 0
  for (const [key, value] of Object.entries(input)) {
    if (count >= MAX_FIELDS) break
    if (typeof value !== 'string' || key.length > MAX_LENGTH || value.length > MAX_LENGTH) continue
    out[key] = value
    count += 1
  }
  return out
}

/** Parses the raw key value. Anything unreadable counts as switched off. */
export function parseProfile(raw: string | null): StoredProfile {
  if (raw === null) return OFF
  try {
    const data: unknown = JSON.parse(raw)
    if (typeof data !== 'object' || data === null || (data as { v?: unknown }).v !== 1) return OFF
    return { enabled: true, values: cleanValues((data as { values?: unknown }).values) }
  } catch {
    return OFF
  }
}

export function readProfile(): StoredProfile {
  const storage = getStorage()
  if (!storage) return OFF
  try {
    return parseProfile(storage.getItem(PROFILE_KEY))
  } catch {
    return OFF
  }
}

/** Writes the key; returns false when the browser refused. */
export function writeProfile(values: ProfileValues): boolean {
  const storage = getStorage()
  if (!storage) return false
  try {
    storage.setItem(PROFILE_KEY, JSON.stringify({ v: 1, values: cleanValues(values) }))
    return true
  } catch {
    return false
  }
}

export function removeProfile(): void {
  const storage = getStorage()
  if (!storage) return
  try {
    storage.removeItem(PROFILE_KEY)
  } catch {
    // Nothing to undo: a browser that blocks removal never let us write either.
  }
}
