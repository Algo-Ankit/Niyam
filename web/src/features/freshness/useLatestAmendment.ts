/**
 * useLatestAmendment: asks the public eCFR versioner for the newest amendment date of 8 CFR 214.2.
 * Used by RegulationFreshness. Sends no student data (a fixed public URL), times out after 8
 * seconds, aborts on unmount, caches the date for 12 hours in sessionStorage, and returns null
 * while loading or after any failure so the caller can stay hidden.
 * Returns: the ISO date string of the latest amendment, or null.
 */
import { useEffect, useState } from 'react'

import { latestAmendment, readCache, VERSIONS_URL, writeCache } from './ecfr'

const TIMEOUT_MS = 8000

export function useLatestAmendment(): string | null {
  const [latest, setLatest] = useState<string | null>(() =>
    typeof window === 'undefined' ? null : readCache(Date.now()),
  )

  useEffect(() => {
    if (latest !== null) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS)

    fetch(VERSIONS_URL, { signal: controller.signal, headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: unknown) => {
        const date = latestAmendment(payload)
        if (date === null) return
        writeCache(date, Date.now())
        setLatest(date)
      })
      .catch(() => {
        // Network error, CORS block, timeout or unmount: the line stays hidden.
      })
      .finally(() => window.clearTimeout(timer))

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [latest])

  return latest
}
