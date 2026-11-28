import { formatDate } from '../lib/format'
import { Icon, Mark } from './Icon'

const OFFICIAL_LINKS = [
  {
    label: '8 CFR 214.2(f) on eCFR',
    href: 'https://www.ecfr.gov/current/title-8/chapter-I/subchapter-B/part-214/section-214.2#p-214.2(f)',
  },
  {
    label: 'USCIS OPT Guidance',
    href: 'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-opt-for-f-1-students',
  },
  {
    label: 'DHS Study in the States',
    href: 'https://studyinthestates.dhs.gov/',
  },
]

export function Footer({ snapshot }: { snapshot: string | null }) {
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div className="footer-main">
          <a href="#top" className="brand footer-brand" aria-label="Niyam, back to top">
            <Mark size={22} />
            <span>Niyam</span>
          </a>
          <p>
            <strong>Not legal advice.</strong> Niyam explains 8 CFR 214.2(f) and computes dates from
            what you tell it. Confirm every deadline with your DSO.
          </p>
          <p className="footer-meta">
            {snapshot ? `Regulation text as of ${formatDate(snapshot)} (eCFR). ` : ''}
            Follow-up questions stay in this page only and clear on reload. No accounts.
          </p>
        </div>
        <nav className="footer-links" aria-label="Official F-1 resources">
          <span className="label">Official references</span>
          <ul>
            {OFFICIAL_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} target="_blank" rel="noopener noreferrer">
                  {link.label}
                  <Icon name="external" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  )
}
