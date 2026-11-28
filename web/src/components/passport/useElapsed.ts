/**
 * useElapsed: milliseconds since `startedAt` (a performance.now() value), refreshed every 100 ms
 * while it is set, 0 when it is null. Shared by the hero scan and the Pipeline scan strip.
 * Story beat: none. Data contract: number in, number out.
 */
import { useEffect, useState } from 'react'

export function useElapsed(startedAt: number | null): number {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (startedAt === null) return
    const timer = setInterval(() => setNow(performance.now()), 100)
    return () => clearInterval(timer)
  }, [startedAt])
  return startedAt === null ? 0 : Math.max(0, now - startedAt)
}
