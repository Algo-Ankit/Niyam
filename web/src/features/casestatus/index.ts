/**
 * Public API of the Case status feature (Student toolkit, "Case status" tab).
 * CaseStatusCard takes no props; the receipt helpers are pure and safe to reuse.
 */
export { CaseStatusCard } from './CaseStatusCard'
export { USCIS_CASE_STATUS_URL, checkReceipt, normalizeReceipt } from './receipt'
export type { ReceiptCheck } from './receipt'
