/*
 * H-1B employer check: official links and the pure helper that turns a typed employer name into
 * a short search term for the USCIS H-1B Employer Data Hub.
 * Used by H1bEmployerCard (Student toolkit, "Employer checks" tab). No bundled employer data and
 * no network calls: the hub has its own search, so Niyam only links to it.
 * Links were checked against uscis.gov and ecfr.gov (HTTP 200) when this file was written.
 */

/* The official hub: employers that filed H-1B petitions, by fiscal year, with first decisions. */
export const HUB_URL = 'https://www.uscis.gov/tools/reports-and-studies/h-1b-employer-data-hub'

/* USCIS page that explains how the hub data is collected and what each column counts. */
export const HUB_ABOUT_URL =
  'https://www.uscis.gov/tools/reports-and-studies/h-1b-employer-data-hub/understanding-our-h-1b-employer-data-hub'

/* The cap-gap rule for F-1 students, 8 CFR 214.2(f)(5)(vi). */
export const CAP_GAP_URL =
  'https://www.ecfr.gov/current/title-8/chapter-I/subchapter-B/part-214/section-214.2#p-214.2(f)(5)(vi)'

export const CAP_GAP_CITATION = '8 CFR 214.2(f)(5)(vi)'

/* Longest name we accept; long enough for any legal name, short enough to keep the status line tidy. */
export const NAME_MAX = 120

/*
 * Legal suffixes the hub's spelling may or may not carry. Searching without them finds both
 * "Acme Labs" and "Acme Labs Inc", so dropping them makes a miss less likely.
 */
const SUFFIXES = new Set([
  'inc',
  'incorporated',
  'llc',
  'llp',
  'lp',
  'ltd',
  'limited',
  'corp',
  'corporation',
  'co',
  'company',
  'plc',
  'pllc',
  'pc',
])

/*
 * Turns "Acme Labs, Inc." into "Acme Labs". Collapses spaces, trims punctuation at the ends and
 * strips trailing legal suffixes. Never returns an empty string for non-empty input: if every
 * word is a suffix, the trimmed input comes back unchanged.
 */
export function searchTerm(raw: string): string {
  const clean = raw.replace(/\s+/g, ' ').trim()
  if (!clean) return ''
  const words = clean.split(' ')
  while (words.length > 1) {
    const last = words[words.length - 1] ?? ''
    if (!SUFFIXES.has(last.toLowerCase().replace(/[^a-z]/g, ''))) break
    words.pop()
  }
  const term = words.join(' ').replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, '')
  return term || clean
}
