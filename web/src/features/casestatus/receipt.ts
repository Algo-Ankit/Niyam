/**
 * Receipt number helpers for the Case status card (Student toolkit, "Case status" tab).
 * Pure functions, no I/O: the receipt number never leaves the browser and is never stored.
 *
 * Format, per uscis.gov "Checking Your Case Status Online": three letters followed by 10 numbers
 * (for example IOE0912345678). USCIS asks to leave out dashes but keep any other character printed
 * on the notice, including asterisks, so normalising drops spaces and dashes, upper cases letters,
 * and keeps asterisks; validation ignores asterisks when it checks the 3 letter + 10 digit shape.
 */

/** Case Status Online landing page, linked from uscis.gov (verified 2026-11-29). */
export const USCIS_CASE_STATUS_URL = 'https://egov.uscis.gov/'
/** USCIS help page that defines the receipt number format. */
export const USCIS_HOW_TO_URL = 'https://www.uscis.gov/tools/checking-your-case-status-online'
/** USCIS case processing times tool. */
export const USCIS_PROCESSING_TIMES_URL = 'https://egov.uscis.gov/processing-times/'

export const RECEIPT_LENGTH = 13
const LETTERS = 3

export type ReceiptCheck =
  | { state: 'empty' }
  | { state: 'partial'; count: number }
  | { state: 'invalid'; message: string; count: number }
  | { state: 'valid'; receipt: string }

/** Upper case, without spaces or dashes; asterisks are kept as USCIS asks. */
export function normalizeReceipt(raw: string): string {
  return raw.replace(/[\s\-\u2010-\u2015]/g, '').toUpperCase()
}

/**
 * Checks a receipt number as the student types. `final` is true on blur or submit: only then is a
 * number that is merely too short reported as an error, so typing is never interrupted by one.
 */
export function checkReceipt(raw: string, final = false): ReceiptCheck {
  const value = normalizeReceipt(raw)
  if (value === '') return { state: 'empty' }

  const core = value.replace(/\*/g, '')
  const count = core.length

  if (/[^A-Z0-9]/.test(core)) {
    return { state: 'invalid', count, message: 'Use letters and digits only.' }
  }
  if (!/^[A-Z]*$/.test(core.slice(0, LETTERS))) {
    return { state: 'invalid', count, message: 'Start with the 3 letters, for example IOE.' }
  }
  if (!/^\d*$/.test(core.slice(LETTERS))) {
    return { state: 'invalid', count, message: 'After the 3 letters, use digits only.' }
  }
  if (count > RECEIPT_LENGTH) {
    return { state: 'invalid', count, message: `That is ${count} characters. It should be 13.` }
  }
  if (count < RECEIPT_LENGTH) {
    return final
      ? { state: 'invalid', count, message: `That is ${count} characters. It should be 13.` }
      : { state: 'partial', count }
  }
  return { state: 'valid', receipt: value }
}

/**
 * The two machine readable style lines at the foot of the card, 36 characters each, padded with
 * "<". The second line echoes what the student typed, so the strip fills as they type.
 */
export function mrzLines(raw: string): [string, string] {
  const width = 36
  const pad = (s: string) => (s + '<'.repeat(width)).slice(0, width)
  const typed = normalizeReceipt(raw).replace(/[^A-Z0-9]/g, '<')
  return [pad('NIYAM<<CASE<STATUS<<I765<OPT'), pad(`RCPT<<${typed}`)]
}
