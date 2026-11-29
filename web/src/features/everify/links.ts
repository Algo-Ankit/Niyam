/**
 * Official sources behind the E-Verify employer check (EVerifyCard). Every URL was checked by hand
 * against the live site; the notes say what each page states, so copy in the card never goes
 * further than its source.
 * Data contract: plain constants, no network calls, no student data.
 */

/* 8 CFR 214.2(f)(10)(ii)(C)(5): the STEM OPT employer must be enrolled in E-Verify and have an EIN. */
export const REG_CITATION = '8 CFR 214.2(f)(10)(ii)(C)(5)'
export const REG_URL =
  'https://www.ecfr.gov/current/title-8/chapter-I/subchapter-B/part-214/section-214.2#p-214.2(f)(10)(ii)(C)(5)'

/*
 * The public E-Verify Employer Search. It is an embedded dashboard with no query parameter, so
 * the card copies the employer name for the student to paste instead of prefilling it.
 */
export const SEARCH_URL = 'https://www.e-verify.gov/e-verify-employer-search'
export const SEARCH_HOST = 'e-verify.gov'

/*
 * Form I-765 instructions, (c)(3)(C) STEM OPT: the student gives the employer's name as listed in
 * E-Verify and its E-Verify Company ID (or Client Company ID) on Form I-765.
 */
export const I765_URL = 'https://www.uscis.gov/i-765'

/* Form I-983, Section 3 (completed by the employer): Employer ID Number (EIN). */
export const I983_URL = 'https://www.ice.gov/doclib/sevis/pdf/i983.pdf'

/* Study in the States STEM OPT overview: the extension goes through an E-Verify employer. */
export const SITS_URL = 'https://studyinthestates.dhs.gov/stem-opt-hub/stem-opt-extension-overview'
