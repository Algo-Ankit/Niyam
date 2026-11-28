/**
 * RegulationFreshness: a one line answer to "is the regulation up to date?". It compares Niyam's
 * copy of 8 CFR 214.2 (the corpus snapshot date) with the latest amendment on eCFR.
 *   current: green square, "Text current as of <snapshot>"
 *   behind:  warn tone, "Amended <date>, after Niyam's copy", linking to the section on eCFR
 *   unknown: no snapshot, "Last amended <date>"
 * Renders nothing while loading or when eCFR cannot be reached.
 * Appears inside the hero status pill (variant "pill") and as a line in the footer (variant
 * "footer", drawn for the navy panel).
 * Props: `snapshot` is the corpus date from GET /api/health (YYYY-MM-DD) or null; `variant`
 * defaults to "pill"; `className` is appended to the root element.
 */
import { formatDate } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { compareFreshness, SECTION_URL } from './ecfr'
import { useLatestAmendment } from './useLatestAmendment'
import './freshness.css'

export interface RegulationFreshnessProps {
  snapshot: string | null
  variant?: 'pill' | 'footer'
  className?: string
}

export function RegulationFreshness({ snapshot, variant = 'pill', className }: RegulationFreshnessProps) {
  const latest = useLatestAmendment()
  if (latest === null) return null

  const state = compareFreshness(snapshot, latest)
  const root = ['freshness', `freshness-${variant}`, `is-${state}`, className].filter(Boolean).join(' ')

  if (state === 'behind') {
    return (
      <a className={root} href={SECTION_URL} target="_blank" rel="noopener noreferrer">
        <span className="freshness-mark" aria-hidden="true" />
        <span className="freshness-text">Amended {formatDate(latest)}, after Niyam's copy</span>
        <Icon name="external" className="icon freshness-icon" />
        <span className="sr-only"> Read the current text on eCFR (opens in a new tab)</span>
      </a>
    )
  }

  return (
    <span className={root}>
      <span className="freshness-mark" aria-hidden="true" />
      <span className="freshness-text">
        {state === 'current' && snapshot
          ? `Text current as of ${formatDate(snapshot)}`
          : `Last amended ${formatDate(latest)}`}
      </span>
      <span className="sr-only">
        {state === 'current' ? `, checked against eCFR (last amended ${formatDate(latest)})` : ', per eCFR'}
      </span>
    </span>
  )
}
