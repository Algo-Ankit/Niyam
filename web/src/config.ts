/**
 * Frontend feature flags. Build time constants, not environment variables, so no deploy setting
 * changes.
 *
 * LIVE_ACTIVITY_SOURCE controls the activity strip in the Live proof beat:
 * - "api":  real signal only, from GET /api/health (status and regulation snapshot date).
 * - "mock": sample counters from lib/liveActivity.ts, always shown with a "Demo data" label.
 * - "off":  no activity strip. The measured numbers (RESULTS.md) still show.
 * Default "off": the backend has no usage stats endpoint, and invented visitor counts on an
 * immigration tool would mislead even with a label (decision D80).
 */
export type LiveActivitySource = 'api' | 'mock' | 'off'

export const LIVE_ACTIVITY_SOURCE: LiveActivitySource = 'off'

/** Public repository, used for the "full report" link next to measured numbers. */
export const REPO_URL = 'https://github.com/Algo-Ankit/Niyam'
