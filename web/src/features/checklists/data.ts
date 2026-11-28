/*
 * Checklist content: four short preparation lists (OPT application, STEM OPT extension, reporting
 * duties, cap-gap) and the map from finding rule names to lists.
 * Used by Checklist.tsx and Checklists.tsx; appears under each answer and in the toolkit tab.
 * Data contract: every item has a stable `id` (it keys the tick state in localStorage, so never
 * rename one), a short `text`, an optional short `hint`, and a `source` on an official site
 * (uscis.gov, studyinthestates.dhs.gov, ice.gov, e-verify.gov). Each line restates what its source
 * page says; no fee amounts and no facts that are not on the linked page.
 */

export type ChecklistId = 'opt' | 'stem' | 'report' | 'capgap'

export interface Source {
  /** Short site name shown on the link, for example "uscis.gov". */
  site: string
  /** What the page is, for the link's accessible name. */
  title: string
  href: string
}

export interface ChecklistItem {
  id: string
  text: string
  hint?: string
  /** Who the line applies to inside a mixed list; shown as a small mono tag. */
  scope?: 'OPT' | 'STEM OPT'
  source: Source
}

export interface Checklist {
  id: ChecklistId
  /** Tab label: two or three words. */
  tab: string
  title: string
  /** Machine readable style code for the card band and strip, A to Z and digits only. */
  code: string
  items: ChecklistItem[]
}

/** The day the links and wording below were last checked against the official pages. */
export const SOURCES_CHECKED = '2026-11-29'

const SRC = {
  opt: {
    site: 'uscis.gov',
    title: 'USCIS: Optional Practical Training for F-1 students',
    href: 'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-opt-for-f-1-students',
  },
  i765: {
    site: 'uscis.gov',
    title: 'USCIS: Form I-765',
    href: 'https://www.uscis.gov/i-765',
  },
  fees: {
    site: 'uscis.gov',
    title: 'USCIS: Fee Schedule (Form G-1055)',
    href: 'https://www.uscis.gov/g-1055',
  },
  stem: {
    site: 'uscis.gov',
    title: 'USCIS: STEM OPT extension',
    href: 'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-extension-for-stem-students-stem-opt',
  },
  stemList: {
    site: 'ice.gov',
    title: 'ICE: DHS STEM Designated Degree Program List',
    href: 'https://www.ice.gov/sevis/schools#dhs-stem-designated-degree-program-list-and-cip-code-nomination-process',
  },
  everify: {
    site: 'e-verify.gov',
    title: 'E-Verify: employer search',
    href: 'https://www.e-verify.gov/e-verify-employer-search',
  },
  i983: {
    site: 'ice.gov',
    title: 'ICE: Form I-983 training plan (PDF)',
    href: 'https://www.ice.gov/doclib/sevis/pdf/i983.pdf',
  },
  portalReporting: {
    site: 'studyinthestates.dhs.gov',
    title: 'Study in the States: OPT student reporting requirements',
    href: 'https://studyinthestates.dhs.gov/sevp-portal-help/maintain-information/opt-student-reporting-requirements',
  },
  portalEmployer: {
    site: 'studyinthestates.dhs.gov',
    title: 'Study in the States: update employer information in the SEVP Portal',
    href: 'https://studyinthestates.dhs.gov/sevp-portal-help/maintain-information/update-employer-information',
  },
  stemReporting: {
    site: 'studyinthestates.dhs.gov',
    title: 'Study in the States: STEM OPT reporting requirements',
    href: 'https://studyinthestates.dhs.gov/stem-opt-hub/for-students/students-stem-opt-reporting-requirements',
  },
  capgap: {
    site: 'uscis.gov',
    title: 'USCIS: cap-gap extension of OPT and F-1 status',
    href: 'https://www.uscis.gov/working-in-the-united-states/temporary-workers/h-1b-specialty-occupations/extension-of-post-completion-optional-practical-training-opt-and-f-1-status-for-eligible-students',
  },
} satisfies Record<string, Source>

export const CHECKLISTS: Checklist[] = [
  {
    id: 'opt',
    tab: 'OPT',
    title: 'Apply for OPT',
    code: 'OPT',
    items: [
      {
        id: 'opt-dso',
        text: 'Ask your DSO to recommend OPT',
        hint: 'They endorse your I-20 and enter it in SEVIS.',
        source: SRC.opt,
      },
      {
        id: 'opt-30',
        text: 'File within 30 days of that recommendation',
        source: SRC.opt,
      },
      {
        id: 'opt-window',
        text: 'File in the window: 90 days before to 60 days after your program end date',
        source: SRC.i765,
      },
      {
        id: 'opt-form',
        text: 'Use the current Form I-765, every page, same edition',
        hint: 'Mixed or missing pages may be rejected.',
        source: SRC.i765,
      },
      {
        id: 'opt-docs',
        text: 'Add the documents the form instructions list',
        source: SRC.i765,
      },
      {
        id: 'opt-fee',
        text: 'Check the current fee on uscis.gov',
        source: SRC.fees,
      },
      {
        id: 'opt-wait',
        text: 'Start work only after approval and your EAD card',
        source: SRC.opt,
      },
    ],
  },
  {
    id: 'stem',
    tab: 'STEM OPT',
    title: 'Apply for the STEM OPT extension',
    code: 'STEM',
    items: [
      {
        id: 'stem-degree',
        text: 'Check your degree is on the DHS STEM list',
        source: SRC.stemList,
      },
      {
        id: 'stem-everify',
        text: 'Check your employer is enrolled in E-Verify',
        hint: 'You will need its E-Verify Company ID or Client Company ID.',
        source: SRC.everify,
      },
      {
        id: 'stem-i983',
        text: 'Fill in Form I-983 with your employer; both sign',
        source: SRC.i983,
      },
      {
        id: 'stem-i20',
        text: 'Get an I-20 your DSO endorsed in the last 60 days',
        source: SRC.stem,
      },
      {
        id: 'stem-window',
        text: 'File Form I-765 up to 90 days before your OPT ends',
        hint: 'And within 60 days of the DSO recommendation.',
        source: SRC.stem,
      },
      {
        id: 'stem-degree-copy',
        text: 'Include a copy of your STEM degree',
        source: SRC.stem,
      },
      {
        id: 'stem-fee',
        text: 'Check the current fee on uscis.gov',
        source: SRC.fees,
      },
    ],
  },
  {
    id: 'report',
    tab: 'Reporting',
    title: 'Report while you work',
    code: 'REPORT',
    items: [
      {
        id: 'rep-address',
        text: 'Report a new address or name within 10 days',
        hint: 'In the SEVP Portal or to your DSO.',
        source: SRC.portalReporting,
      },
      {
        id: 'rep-employer',
        scope: 'OPT',
        text: 'Add each employer in the SEVP Portal',
        hint: 'Changing jobs: end the old one, add the new one.',
        source: SRC.portalEmployer,
      },
      {
        id: 'rep-validate',
        scope: 'STEM OPT',
        text: 'Confirm your details with your DSO every 6 months',
        source: SRC.stemReporting,
      },
      {
        id: 'rep-changes',
        scope: 'STEM OPT',
        text: 'Report changes, including a lost job, within 10 days',
        source: SRC.stemReporting,
      },
      {
        id: 'rep-eval12',
        scope: 'STEM OPT',
        text: 'Send the 12 month self evaluation (Form I-983)',
        hint: 'Signed by you and your employer.',
        source: SRC.stemReporting,
      },
      {
        id: 'rep-new-i983',
        scope: 'STEM OPT',
        text: 'New employer: new Form I-983 within 10 days',
        hint: 'The new employer must be in E-Verify first.',
        source: SRC.stemReporting,
      },
      {
        id: 'rep-final',
        scope: 'STEM OPT',
        text: 'Leaving a job: final evaluation within 10 days',
        source: SRC.stemReporting,
      },
      {
        id: 'rep-days',
        text: 'Track unemployment: 90 days on OPT, 150 in total with STEM',
        source: SRC.stem,
      },
    ],
  },
  {
    id: 'capgap',
    tab: 'Cap-gap',
    title: 'Stay covered in the cap-gap',
    code: 'CAPGAP',
    items: [
      {
        id: 'cap-petition',
        text: 'Confirm your H-1B petition was filed on time',
        hint: 'Cap-subject, asking for a change of status, not consular processing.',
        source: SRC.capgap,
      },
      {
        id: 'cap-auto',
        text: 'No separate application: the extension is automatic',
        source: SRC.capgap,
      },
      {
        id: 'cap-i20',
        text: 'Ask your DSO for an updated I-20',
        hint: 'Bring the petition copy and its receipt.',
        source: SRC.capgap,
      },
      {
        id: 'cap-end',
        text: 'Know the end: April 1 of the H-1B fiscal year or the H-1B start, if earlier',
        source: SRC.capgap,
      },
      {
        id: 'cap-denied',
        text: 'If the petition is denied or withdrawn, talk to your DSO at once',
        hint: 'The extension ends; USCIS describes a 60 day period to leave in most cases.',
        source: SRC.capgap,
      },
    ],
  },
]

export const CHECKLIST_BY_ID: Record<ChecklistId, Checklist> = Object.fromEntries(
  CHECKLISTS.map((list) => [list.id, list]),
) as Record<ChecklistId, Checklist>

/**
 * Which lists a finding's rule calls for. Rules not listed here (departure_period, for example)
 * have no preparation list of their own.
 */
export function listsForRule(rule: string): ChecklistId[] {
  if (rule === 'opt_filing_window' || rule === 'opt_latest_start_date') return ['opt']
  if (rule === 'opt_completion_limit' || rule === 'unemployment_days') return ['report']
  if (rule === 'stem_filing_window' || rule === 'stem_period') return ['stem', 'report']
  if (rule.startsWith('stem_')) return ['report']
  if (rule.startsWith('cap_gap')) return ['capgap']
  return []
}

/** The distinct lists for a set of findings, in the fixed order opt, stem, report, capgap. */
export function listsForFindings(findings: readonly { rule: string; status: string }[]): ChecklistId[] {
  const wanted = new Set<ChecklistId>()
  for (const finding of findings) {
    if (finding.status === 'not_applicable') continue
    for (const id of listsForRule(finding.rule)) wanted.add(id)
  }
  return CHECKLISTS.map((list) => list.id).filter((id) => wanted.has(id))
}
