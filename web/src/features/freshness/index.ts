/**
 * Public API of the freshness feature: <RegulationFreshness snapshot variant? /> for the hero
 * status pill and the footer, plus the pure helpers in case another view wants the same check.
 */
export { RegulationFreshness, type RegulationFreshnessProps } from './RegulationFreshness'
export { compareFreshness, latestAmendment, SECTION_URL, type Freshness } from './ecfr'
export { useLatestAmendment } from './useLatestAmendment'
