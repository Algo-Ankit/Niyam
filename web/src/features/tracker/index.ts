/**
 * Public API of the unemployment day tracker (Student toolkit, tab "Unemployment days").
 * UnemploymentTracker is the card; countUnemployment and trackerMessage are the pure helpers
 * behind it, exported for reuse and checks.
 */
export { UnemploymentTracker } from './UnemploymentTracker'
export { countUnemployment, OPT_LIMIT, STEM_LIMIT } from './count'
export type { JobPeriod, TrackerCount, TrackerInput, TrackerResult } from './count'
export { trackerMessage } from './message'
export { STORAGE_KEY } from './storage'
