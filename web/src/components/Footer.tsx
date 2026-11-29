/**
 * Footer: the page's closing panel, a rounded navy card inset from the page edges. Brand and a one
 * line description, three link columns, the "not legal advice" note with the regulation snapshot
 * date, and a row of days that ends on the cobalt deadline under a large faded wordmark. The
 * project column links to the source with the GitHub mark and notes the MIT license. It also
 * mounts the recorded answer's print sheet (hidden on screen), so printing the homepage yields a
 * complete answer document.
 * Story beat: none (after beat 9).
 * Props: `snapshot` is the eCFR snapshot date from /api/health (YYYY-MM-DD), or null when unknown.
 */
// Footer styles ride in the footer's own lazy chunk.
import '../styles/footer.css'

import { RegulationFreshness } from '../features/freshness'
import { Icon, Mark, Wordmark, type IconName } from './Icon'
import { RecordedPrint } from './print/RecordedPrint'

interface FooterLink {
  label: string
  href: string
  mark?: IconName
}

const EXPLORE_LINKS: FooterLink[] = [
  { label: 'How it works', href: '#how' },
  { label: 'See an answer', href: '#proof' },
  { label: 'Questions', href: '#faq' },
]

const OFFICIAL_LINKS: FooterLink[] = [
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

const PROJECT_LINKS: FooterLink[] = [
  { label: 'Source code on GitHub', href: 'https://github.com/Algo-Ankit/Niyam', mark: 'github' },
]

// Enough squares to cross the widest content column; the row is clipped from the left, so the
// deadline (first in the DOM, drawn last by row-reverse) always ends the row on the right.
const DAY_COUNT = 72

function ExternalLink({ label, href, mark }: FooterLink) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {mark && <Icon name={mark} className="icon footer-link-mark" />}
      <span className="footer-link-text">{label}</span>
      <Icon name="external" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  )
}

export function Footer({ snapshot }: { snapshot: string | null }) {
  return (
    <footer className="footer">
      <RecordedPrint />
      <div className="footer-panel">
        <div className="wrap footer-inner">
          <div className="footer-top">
            <div className="footer-intro">
              <a href="#top" className="brand footer-brand" aria-label="Niyam, back to top">
                <Mark size={24} />
                <Wordmark height={20} />
              </a>
              <p className="footer-tagline">
                OPT, STEM OPT and cap-gap dates worked out from your own message, each one tied to
                the paragraph of 8 CFR 214.2(f) behind it.
              </p>
            </div>

            <div className="footer-cols">
              <nav className="footer-col" aria-label="Explore">
                <h2 className="footer-col-title">Explore</h2>
                <ul>
                  {EXPLORE_LINKS.map((link) => (
                    <li key={link.href}>
                      <a href={link.href}>
                        <span className="footer-link-text">{link.label}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
              <nav className="footer-col" aria-label="Official F-1 resources">
                <h2 className="footer-col-title">Official references</h2>
                <ul>
                  {OFFICIAL_LINKS.map((link) => (
                    <li key={link.href}>
                      <ExternalLink {...link} />
                    </li>
                  ))}
                </ul>
              </nav>
              <nav className="footer-col" aria-label="Project">
                <h2 className="footer-col-title">Project</h2>
                <ul>
                  {PROJECT_LINKS.map((link) => (
                    <li key={link.href}>
                      <ExternalLink {...link} />
                    </li>
                  ))}
                </ul>
                <p className="footer-license">
                  <span className="footer-license-dot" aria-hidden="true" />
                  Open source, MIT license
                </p>
              </nav>
            </div>
          </div>

          <div className="footer-days" aria-hidden="true">
            {Array.from({ length: DAY_COUNT }, (_, i) => (
              <i key={i} className={i === 0 ? 'is-deadline' : undefined} />
            ))}
          </div>

          <div className="footer-legal">
            <p>
              <strong>Not legal advice.</strong> Niyam explains 8 CFR 214.2(f) and computes dates
              from what you tell it. Confirm every deadline with your DSO.
            </p>
            <div className="footer-meta">
              <RegulationFreshness snapshot={snapshot} variant="footer" />
              <p>Follow-up questions stay in this page only and clear on reload. No accounts.</p>
            </div>
          </div>
        </div>

        <p className="footer-wordmark" aria-hidden="true">
          Niyam
        </p>
      </div>
    </footer>
  )
}
