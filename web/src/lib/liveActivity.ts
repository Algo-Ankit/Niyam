/**
 * Live activity data for the Live proof beat, selected by LIVE_ACTIVITY_SOURCE (src/config.ts).
 * The "api" source reuses the health response App already fetches; it never calls a new endpoint.
 */
import { useEffect, useState } from 'react'

import type { LiveActivitySource } from '../config'

export interface ActivityCounter {
  label: string
  value: number
}

export interface ActivityEvent {
  id: number
  text: string
}

export interface LiveActivity {
  source: LiveActivitySource
  demo: boolean
  counters: ActivityCounter[]
  events: ActivityEvent[]
}

// MOCK: sample values, shown only when LIVE_ACTIVITY_SOURCE is "mock"; the backend has no usage endpoint (D80).
const MOCK_COUNTERS: ActivityCounter[] = [
  { label: 'Questions answered today', value: 128 },
  { label: 'Deadlines computed today', value: 412 },
  { label: 'Paragraphs cited today', value: 377 },
]

// MOCK: invented, anonymous sample events, shown only when LIVE_ACTIVITY_SOURCE is "mock" (D80).
const MOCK_EVENTS = [
  'Someone checked an OPT filing window',
  'Someone counted unemployment days on STEM OPT',
  'Someone asked about the STEM 12 month evaluation',
  'Someone checked their latest OPT start date',
  'Someone asked about the cap-gap extension',
]

const MOCK_TICK_MS = 2600

/**
 * Returns the activity to show, or null when the strip is off or has nothing real to show.
 * `healthOk` is true once GET /api/health has answered.
 */
export function useLiveActivity(source: LiveActivitySource, healthOk: boolean): LiveActivity | null {
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (source !== 'mock') return
    const timer = window.setInterval(() => setTick((t) => t + 1), MOCK_TICK_MS)
    return () => window.clearInterval(timer)
  }, [source])

  if (source === 'off') return null
  if (source === 'api') {
    return healthOk ? { source, demo: false, counters: [], events: [] } : null
  }
  const events = [0, 1, 2].map((offset) => {
    const id = tick + offset
    return { id, text: MOCK_EVENTS[id % MOCK_EVENTS.length] as string }
  })
  return {
    source,
    demo: true,
    counters: MOCK_COUNTERS.map((c, i) => ({ ...c, value: c.value + tick * (i + 1) })),
    events,
  }
}
